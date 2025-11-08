# Design Document

## Introduction

This document outlines the technical architecture for an ETL pipeline system that processes parquet files using AWS Glue, transforms them to JSON format, and stores metadata in DynamoDB with a React frontend interface.

## System Architecture

### High-Level Architecture
```
Frontend (React) -> API Gateway -> Lambda -> AWS Glue -> S3 + DynamoDB
```

### Components

#### Frontend Layer
- **Technology**: React application hosted locally
- **Responsibilities**: File upload interface, job status monitoring, result download
- **Key Features**: File selection, upload progress, job status display, download functionality

#### API Layer
- **Technology**: AWS API Gateway + Lambda Functions (Node.js)
- **Functions**:
  - File Upload Handler: Manages S3 uploads
  - Job Trigger Handler: Initiates Glue jobs
  - Status Checker: Monitors job progress
  - Download Handler: Provides file download links
  - Metadata Retriever: Fetches processing history

#### Processing Layer
- **Technology**: AWS Glue ETL Jobs
- **Responsibilities**: 
  - Read parquet files from S3
  - Transform data to JSON format
  - Write JSON output to S3
  - Update metadata in DynamoDB

#### Storage Layer
- **Input Storage**: S3 bucket for parquet files
- **Output Storage**: S3 bucket for JSON files
- **Metadata Storage**: DynamoDB table for job metadata

## Data Flow

### Upload Process
1. User selects parquet file in React frontend
2. Frontend uploads file directly to S3 input bucket
3. Upload completion triggers metadata creation in DynamoDB

### ETL Process
1. User triggers ETL job via frontend
2. API Gateway receives request, Lambda invokes Glue job
3. Glue job reads parquet from S3 input bucket
4. Glue transforms parquet to JSON format
5. Glue writes JSON to S3 output bucket
6. Glue updates DynamoDB with job completion status

### Download Process
1. User requests download via frontend
2. Lambda generates pre-signed S3 URL for JSON file
3. Frontend initiates download using pre-signed URL

## Database Schema

### DynamoDB Table: etl-job-metadata
```
Primary Key: jobId (String)
Attributes:
- fileName (String)
- inputLocation (String)
- outputLocation (String)
- status (String) // PENDING, RUNNING, SUCCEEDED, FAILED
- createdAt (String)
- completedAt (String)
- errorMessage (String)
```

## AWS Services Configuration

### S3 Buckets
- **Input Bucket**: `etl-input-{random-suffix}`
- **Output Bucket**: `etl-output-{random-suffix}`
- **Lifecycle**: No automatic deletion for testing purposes

### AWS Glue Job
- **Type**: Python Shell Job
- **Runtime**: Python 3.9
- **Script Location**: S3 bucket for Glue scripts
- **IAM Role**: Access to S3 buckets and DynamoDB table

### Lambda Functions
- **Runtime**: Node.js 18.x
- **Memory**: 256 MB
- **Timeout**: 30 seconds (60 seconds for file operations)
- **Environment Variables**: S3 bucket names, DynamoDB table name

### API Gateway
- **Type**: REST API
- **CORS**: Enabled for local React development
- **Endpoints**:
  - POST /upload - File upload initiation
  - POST /jobs - Trigger ETL job
  - GET /jobs/{jobId} - Get job status
  - GET /download/{jobId} - Get download URL

## Security Considerations

### IAM Roles and Policies
- Glue execution role with S3 and DynamoDB permissions
- Lambda execution roles with minimal required permissions
- S3 bucket policies for secure access

### Data Protection
- S3 server-side encryption enabled
- DynamoDB encryption at rest
- API Gateway request validation

## Deployment Strategy

### Infrastructure as Code
- **Tool**: AWS CDK (TypeScript)
- **Stacks**: Single stack containing all resources
- **Deployment**: Manual deployment via CDK CLI

### Local Development
- React frontend runs on localhost:3000
- API Gateway provides CORS-enabled endpoints
- Local testing with sample parquet files

## Performance Considerations

### Scalability
- Glue jobs auto-scale based on data size
- Lambda functions handle concurrent requests
- S3 provides unlimited storage capacity

### Optimization
- Glue job memory allocation based on file sizes
- Efficient parquet to JSON transformation
- Minimal data transfer between services

## Error Handling

### Job Failures
- Glue job failures logged to CloudWatch
- DynamoDB updated with error status and message
- Frontend displays user-friendly error messages

### Network Issues
- Retry logic for API calls
- Timeout handling for long-running operations
- Graceful degradation for offline scenarios

## Monitoring and Logging

### CloudWatch Integration
- Glue job execution logs
- Lambda function performance metrics
- API Gateway request/response logging

### Operational Metrics
- Job success/failure rates
- Processing time per file size
- API response times
