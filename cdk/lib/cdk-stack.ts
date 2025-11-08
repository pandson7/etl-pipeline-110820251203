import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as glue from 'aws-cdk-lib/aws-glue';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export class EtlPipelineStack110820251203 extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const suffix = '110820251203';

    // S3 Buckets
    const inputBucket = new s3.Bucket(this, `EtlInputBucket${suffix}`, {
      bucketName: `etl-input-${suffix}`,
      cors: [{
        allowedHeaders: ['*'],
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST, s3.HttpMethods.DELETE, s3.HttpMethods.HEAD],
        allowedOrigins: ['*'],
        exposedHeaders: ['ETag'],
        maxAge: 3000
      }],
      encryption: s3.BucketEncryption.S3_MANAGED
    });

    const outputBucket = new s3.Bucket(this, `EtlOutputBucket${suffix}`, {
      bucketName: `etl-output-${suffix}`,
      cors: [{
        allowedHeaders: ['*'],
        allowedMethods: [s3.HttpMethods.GET, s3.HttpMethods.PUT, s3.HttpMethods.POST, s3.HttpMethods.DELETE, s3.HttpMethods.HEAD],
        allowedOrigins: ['*'],
        exposedHeaders: ['ETag'],
        maxAge: 3000
      }],
      encryption: s3.BucketEncryption.S3_MANAGED
    });

    const scriptBucket = new s3.Bucket(this, `EtlScriptBucket${suffix}`, {
      bucketName: `etl-scripts-${suffix}`,
      encryption: s3.BucketEncryption.S3_MANAGED
    });

    // DynamoDB Table
    const metadataTable = new dynamodb.Table(this, `EtlMetadataTable${suffix}`, {
      tableName: `etl-job-metadata-${suffix}`,
      partitionKey: { name: 'jobId', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PROVISIONED,
      readCapacity: 5,
      writeCapacity: 5,
      encryption: dynamodb.TableEncryption.AWS_MANAGED
    });

    metadataTable.autoScaleReadCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    metadataTable.autoScaleWriteCapacity({
      minCapacity: 1,
      maxCapacity: 10
    });

    // Glue IAM Role
    const glueRole = new iam.Role(this, `GlueRole${suffix}`, {
      assumedBy: new iam.ServicePrincipal('glue.amazonaws.com'),
      managedPolicies: [
        iam.ManagedPolicy.fromAwsManagedPolicyName('service-role/AWSGlueServiceRole')
      ],
      inlinePolicies: {
        S3Access: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['s3:GetObject', 's3:PutObject', 's3:DeleteObject', 's3:ListBucket'],
              resources: [
                inputBucket.bucketArn,
                `${inputBucket.bucketArn}/*`,
                outputBucket.bucketArn,
                `${outputBucket.bucketArn}/*`,
                scriptBucket.bucketArn,
                `${scriptBucket.bucketArn}/*`
              ]
            })
          ]
        }),
        DynamoDBAccess: new iam.PolicyDocument({
          statements: [
            new iam.PolicyStatement({
              effect: iam.Effect.ALLOW,
              actions: ['dynamodb:PutItem', 'dynamodb:UpdateItem', 'dynamodb:GetItem'],
              resources: [metadataTable.tableArn]
            })
          ]
        })
      }
    });

    // Glue Job
    const glueJob = new glue.CfnJob(this, `EtlGlueJob${suffix}`, {
      name: `etl-parquet-to-json-${suffix}`,
      role: glueRole.roleArn,
      command: {
        name: 'pythonshell',
        pythonVersion: '3.9',
        scriptLocation: `s3://${scriptBucket.bucketName}/glue-script.py`
      },
      defaultArguments: {
        '--INPUT_BUCKET': inputBucket.bucketName,
        '--OUTPUT_BUCKET': outputBucket.bucketName,
        '--METADATA_TABLE': metadataTable.tableName
      },
      maxCapacity: 1
    });

    // Lambda Functions
    const uploadLambda = new lambda.Function(this, `UploadLambda${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { S3Client, PutObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { DynamoDBClient, PutItemCommand } = require('@aws-sdk/client-dynamodb');

const s3 = new S3Client({});
const dynamodb = new DynamoDBClient({});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*'
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  try {
    const { fileName } = JSON.parse(event.body);
    const jobId = Date.now().toString();
    
    const command = new PutObjectCommand({
      Bucket: process.env.INPUT_BUCKET,
      Key: fileName,
      ContentType: 'application/octet-stream'
    });
    
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
    
    await dynamodb.send(new PutItemCommand({
      TableName: process.env.METADATA_TABLE,
      Item: {
        jobId: { S: jobId },
        fileName: { S: fileName },
        inputLocation: { S: \`s3://\${process.env.INPUT_BUCKET}/\${fileName}\` },
        status: { S: 'PENDING' },
        createdAt: { S: new Date().toISOString() }
      }
    }));
    
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ uploadUrl, jobId })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      environment: {
        INPUT_BUCKET: inputBucket.bucketName,
        METADATA_TABLE: metadataTable.tableName
      }
    });

    const jobTriggerLambda = new lambda.Function(this, `JobTriggerLambda${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { GlueClient, StartJobRunCommand } = require('@aws-sdk/client-glue');
const { DynamoDBClient, UpdateItemCommand } = require('@aws-sdk/client-dynamodb');

const glue = new GlueClient({});
const dynamodb = new DynamoDBClient({});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*'
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  try {
    const { jobId, fileName } = JSON.parse(event.body);
    
    const result = await glue.send(new StartJobRunCommand({
      JobName: process.env.GLUE_JOB_NAME,
      Arguments: {
        '--JOB_ID': jobId,
        '--FILE_NAME': fileName
      }
    }));
    
    await dynamodb.send(new UpdateItemCommand({
      TableName: process.env.METADATA_TABLE,
      Key: { jobId: { S: jobId } },
      UpdateExpression: 'SET #status = :status, glueJobRunId = :runId',
      ExpressionAttributeNames: { '#status': 'status' },
      ExpressionAttributeValues: {
        ':status': { S: 'RUNNING' },
        ':runId': { S: result.JobRunId }
      }
    }));
    
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ jobRunId: result.JobRunId })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      environment: {
        GLUE_JOB_NAME: glueJob.name!,
        METADATA_TABLE: metadataTable.tableName
      }
    });

    const statusLambda = new lambda.Function(this, `StatusLambda${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { DynamoDBClient, GetItemCommand } = require('@aws-sdk/client-dynamodb');

const dynamodb = new DynamoDBClient({});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*'
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  try {
    const jobId = event.pathParameters.jobId;
    
    const result = await dynamodb.send(new GetItemCommand({
      TableName: process.env.METADATA_TABLE,
      Key: { jobId: { S: jobId } }
    }));
    
    if (!result.Item) {
      return {
        statusCode: 404,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'Job not found' })
      };
    }
    
    const item = {};
    for (const [key, value] of Object.entries(result.Item)) {
      item[key] = Object.values(value)[0];
    }
    
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify(item)
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      environment: {
        METADATA_TABLE: metadataTable.tableName
      }
    });

    const downloadLambda = new lambda.Function(this, `DownloadLambda${suffix}`, {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromInline(`
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { DynamoDBClient, GetItemCommand } = require('@aws-sdk/client-dynamodb');

const s3 = new S3Client({});
const dynamodb = new DynamoDBClient({});

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Allow-Methods': '*'
};

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers: corsHeaders, body: '' };
  }

  try {
    const jobId = event.pathParameters.jobId;
    
    const result = await dynamodb.send(new GetItemCommand({
      TableName: process.env.METADATA_TABLE,
      Key: { jobId: { S: jobId } }
    }));
    
    if (!result.Item || result.Item.status.S !== 'SUCCEEDED') {
      return {
        statusCode: 404,
        headers: corsHeaders,
        body: JSON.stringify({ error: 'File not ready or job not completed' })
      };
    }
    
    const outputKey = \`\${jobId}.json\`;
    const command = new GetObjectCommand({
      Bucket: process.env.OUTPUT_BUCKET,
      Key: outputKey
    });
    
    const downloadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
    
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({ downloadUrl })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ error: error.message })
    };
  }
};
      `),
      environment: {
        OUTPUT_BUCKET: outputBucket.bucketName,
        METADATA_TABLE: metadataTable.tableName
      }
    });

    // Grant permissions
    inputBucket.grantReadWrite(uploadLambda);
    outputBucket.grantRead(downloadLambda);
    metadataTable.grantReadWriteData(uploadLambda);
    metadataTable.grantReadWriteData(jobTriggerLambda);
    metadataTable.grantReadData(statusLambda);
    metadataTable.grantReadData(downloadLambda);

    jobTriggerLambda.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['glue:StartJobRun'],
      resources: [`arn:aws:glue:${this.region}:${this.account}:job/${glueJob.name}`]
    }));

    // API Gateway
    const api = new apigateway.RestApi(this, `EtlApi${suffix}`, {
      restApiName: `etl-pipeline-api-${suffix}`,
      defaultCorsPreflightOptions: {
        allowOrigins: apigateway.Cors.ALL_ORIGINS,
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: ['*']
      }
    });

    const upload = api.root.addResource('upload');
    upload.addMethod('POST', new apigateway.LambdaIntegration(uploadLambda));

    const jobs = api.root.addResource('jobs');
    jobs.addMethod('POST', new apigateway.LambdaIntegration(jobTriggerLambda));
    
    const jobStatus = jobs.addResource('{jobId}');
    jobStatus.addMethod('GET', new apigateway.LambdaIntegration(statusLambda));

    const download = api.root.addResource('download');
    const downloadJob = download.addResource('{jobId}');
    downloadJob.addMethod('GET', new apigateway.LambdaIntegration(downloadLambda));

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: api.url,
      description: 'API Gateway URL'
    });

    new cdk.CfnOutput(this, 'InputBucketName', {
      value: inputBucket.bucketName,
      description: 'Input S3 Bucket Name'
    });

    new cdk.CfnOutput(this, 'OutputBucketName', {
      value: outputBucket.bucketName,
      description: 'Output S3 Bucket Name'
    });

    new cdk.CfnOutput(this, 'ScriptBucketName', {
      value: scriptBucket.bucketName,
      description: 'Script S3 Bucket Name'
    });
  }
}
