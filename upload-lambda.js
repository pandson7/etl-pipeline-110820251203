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
      Bucket: 'etl-input-110820251203',
      Key: fileName,
      ContentType: 'application/octet-stream'
    });
    
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 3600 });
    
    await dynamodb.send(new PutItemCommand({
      TableName: 'etl-job-metadata-110820251203',
      Item: {
        jobId: { S: jobId },
        fileName: { S: fileName },
        inputLocation: { S: `s3://etl-input-110820251203/${fileName}` },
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
