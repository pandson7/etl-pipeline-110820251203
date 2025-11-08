import sys
import boto3
import pandas as pd
from datetime import datetime
import json

def main():
    # Get job arguments
    args = {}
    for i in range(len(sys.argv)):
        if sys.argv[i].startswith('--'):
            key = sys.argv[i][2:]
            if i + 1 < len(sys.argv) and not sys.argv[i + 1].startswith('--'):
                args[key] = sys.argv[i + 1]
    
    input_bucket = args.get('INPUT_BUCKET')
    output_bucket = args.get('OUTPUT_BUCKET')
    metadata_table = args.get('METADATA_TABLE')
    job_id = args.get('JOB_ID')
    file_name = args.get('FILE_NAME')
    
    s3_client = boto3.client('s3')
    dynamodb = boto3.client('dynamodb')
    
    try:
        # Update status to RUNNING
        dynamodb.update_item(
            TableName=metadata_table,
            Key={'jobId': {'S': job_id}},
            UpdateExpression='SET #status = :status',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={':status': {'S': 'RUNNING'}}
        )
        
        # Read parquet file from S3
        input_key = file_name
        input_path = f's3://{input_bucket}/{input_key}'
        
        # Download file locally first
        local_input_path = f'/tmp/{file_name}'
        s3_client.download_file(input_bucket, input_key, local_input_path)
        
        # Read parquet file
        df = pd.read_parquet(local_input_path)
        
        # Convert to JSON
        json_data = df.to_json(orient='records', date_format='iso')
        
        # Upload JSON to output bucket
        output_key = f'{job_id}.json'
        s3_client.put_object(
            Bucket=output_bucket,
            Key=output_key,
            Body=json_data,
            ContentType='application/json'
        )
        
        # Update metadata with success
        output_location = f's3://{output_bucket}/{output_key}'
        dynamodb.update_item(
            TableName=metadata_table,
            Key={'jobId': {'S': job_id}},
            UpdateExpression='SET #status = :status, outputLocation = :output, completedAt = :completed',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={
                ':status': {'S': 'SUCCEEDED'},
                ':output': {'S': output_location},
                ':completed': {'S': datetime.now().isoformat()}
            }
        )
        
        print(f"Successfully processed {file_name} to {output_key}")
        
    except Exception as e:
        # Update metadata with failure
        error_message = str(e)
        dynamodb.update_item(
            TableName=metadata_table,
            Key={'jobId': {'S': job_id}},
            UpdateExpression='SET #status = :status, errorMessage = :error, completedAt = :completed',
            ExpressionAttributeNames={'#status': 'status'},
            ExpressionAttributeValues={
                ':status': {'S': 'FAILED'},
                ':error': {'S': error_message},
                ':completed': {'S': datetime.now().isoformat()}
            }
        )
        print(f"Error processing {file_name}: {error_message}")
        raise e

if __name__ == "__main__":
    main()
