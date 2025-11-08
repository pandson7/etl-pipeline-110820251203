# ETL Pipeline Solution Cost Analysis Estimate Report

## Service Overview

ETL Pipeline Solution is a fully managed, serverless service that allows you to This project uses multiple AWS services.. This service follows a pay-as-you-go pricing model, making it cost-effective for various workloads.

## Pricing Model

This cost analysis estimate is based on the following pricing model:
- **ON DEMAND** pricing (pay-as-you-go) unless otherwise specified
- Standard service configurations without reserved capacity or savings plans
- No caching or optimization techniques applied

## Assumptions

- Standard ON DEMAND pricing model for all services
- US East (N. Virginia) region for all resources
- No Reserved Instances or Savings Plans applied
- Average parquet file size of 100MB
- ETL jobs run for approximately 5 minutes per file
- Lambda functions use 256MB memory allocation
- DynamoDB uses on-demand billing mode
- API Gateway REST API (not HTTP API)
- No caching enabled for API Gateway
- Standard S3 storage class for all data

## Limitations and Exclusions

- Data transfer costs between regions
- CloudWatch logging and monitoring costs
- VPC endpoint costs if used
- Development and testing environment costs
- CDK deployment and infrastructure management costs
- React frontend hosting costs (runs locally)
- SSL certificate costs for custom domains
- Backup and disaster recovery costs

## Cost Breakdown

### Unit Pricing Details

| Service | Resource Type | Unit | Price | Free Tier |
|---------|--------------|------|-------|------------|
| AWS Glue ETL Jobs | Etl Jobs | DPU-hour | $0.44 | No free tier available for AWS Glue |
| AWS Lambda Functions | Requests | 1,000,000 requests | $0.20 | 1M requests and 400,000 GB-seconds per month free |
| AWS Lambda Functions | Compute | GB-second | $0.0000166667 | 1M requests and 400,000 GB-seconds per month free |
| Amazon S3 Storage | Storage | GB/month (first 50TB) | $0.023 | 5GB storage and 20,000 GET requests free for 12 months |
| Amazon S3 Storage | Put Requests | 1,000 requests | $0.0005 | 5GB storage and 20,000 GET requests free for 12 months |
| Amazon S3 Storage | Get Requests | 1,000 requests | $0.0004 | 5GB storage and 20,000 GET requests free for 12 months |
| Amazon DynamoDB | Read Requests | million read request read requests | $0.125 | 25GB storage and 25 RCU/WCU free permanently |
| Amazon DynamoDB | Write Requests | million write request write requests | $0.625 | 25GB storage and 25 RCU/WCU free permanently |
| Amazon DynamoDB | Storage | GB/month (beyond 25GB free) | $0.25 | 25GB storage and 25 RCU/WCU free permanently |
| Amazon API Gateway | Api Requests | million requests (first 333M) | $3.50 | 1M API calls free for 12 months |

### Cost Calculation

| Service | Usage | Calculation | Monthly Cost |
|---------|-------|-------------|-------------|
| AWS Glue ETL Jobs | Processing parquet files with Python Shell jobs using 2 DPUs (Low Usage: 10 files/month × 5 min/file × 2 DPUs = 1.67 DPU-hours, Medium Usage: 100 files/month × 5 min/file × 2 DPUs = 16.67 DPU-hours, High Usage: 1000 files/month × 5 min/file × 2 DPUs = 166.67 DPU-hours) | {'low': '$0.44 × 1.67 DPU-hours = $0.73/month', 'medium': '$0.44 × 16.67 DPU-hours = $7.33/month', 'high': '$0.44 × 166.67 DPU-hours = $73.33/month'} | $0.44 per DPU-hour |
| AWS Lambda Functions | 5 Lambda functions for API operations with 256MB memory (Low Usage: 500 requests/month × 5 functions = 2,500 requests, Medium Usage: 5,000 requests/month × 5 functions = 25,000 requests, High Usage: 50,000 requests/month × 5 functions = 250,000 requests) | {'low': 'Within free tier = $0.00/month', 'medium': 'Within free tier = $0.00/month', 'high': 'Within free tier = $0.00/month'} | Based on requests and compute time |
| Amazon S3 Storage | Storage for input parquet files and output JSON files (Low Usage: 1GB input + 1GB output = 2GB storage, Medium Usage: 10GB input + 10GB output = 20GB storage, High Usage: 100GB input + 100GB output = 200GB storage) | {'low': '$0.023 × 2GB = $0.05/month (within free tier)', 'medium': '$0.023 × 20GB = $0.46/month', 'high': '$0.023 × 200GB = $4.60/month'} | Based on storage volume and requests |
| Amazon DynamoDB | Metadata storage for ETL job tracking using on-demand billing (Low Usage: 1,000 reads + 500 writes per month, <1GB storage, Medium Usage: 10,000 reads + 5,000 writes per month, <1GB storage, High Usage: 100,000 reads + 50,000 writes per month, 2GB storage) | {'low': 'Within free tier = $0.00/month', 'medium': 'Within free tier = $0.00/month', 'high': 'Within free tier for requests + storage = $0.00/month'} | Based on read/write request units and storage |
| Amazon API Gateway | REST API for ETL pipeline management with 5 endpoints (Low Usage: 2,500 API calls per month, Medium Usage: 25,000 API calls per month, High Usage: 250,000 API calls per month) | {'low': 'Within free tier = $0.00/month', 'medium': 'Within free tier = $0.00/month', 'high': 'Within free tier = $0.00/month'} | Based on API requests received |
| **Total** | **All services** | **Sum of all calculations** | **$0.44/month** |

### Free Tier

Free tier information by service:
- **AWS Glue ETL Jobs**: No free tier available for AWS Glue
- **AWS Lambda Functions**: 1M requests and 400,000 GB-seconds per month free
- **Amazon S3 Storage**: 5GB storage and 20,000 GET requests free for 12 months
- **Amazon DynamoDB**: 25GB storage and 25 RCU/WCU free permanently
- **Amazon API Gateway**: 1M API calls free for 12 months

## Cost Scaling with Usage

The following table illustrates how cost estimates scale with different usage levels:

| Service | Low Usage | Medium Usage | High Usage |
|---------|-----------|--------------|------------|
| AWS Glue ETL Jobs | $0/month | $0/month | $0/month |
| AWS Lambda Functions | Varies | Varies | Varies |
| Amazon S3 Storage | Varies | Varies | Varies |
| Amazon DynamoDB | Varies | Varies | Varies |
| Amazon API Gateway | Varies | Varies | Varies |

### Key Cost Factors

- **AWS Glue ETL Jobs**: Processing parquet files with Python Shell jobs using 2 DPUs
- **AWS Lambda Functions**: 5 Lambda functions for API operations with 256MB memory
- **Amazon S3 Storage**: Storage for input parquet files and output JSON files
- **Amazon DynamoDB**: Metadata storage for ETL job tracking using on-demand billing
- **Amazon API Gateway**: REST API for ETL pipeline management with 5 endpoints

## Projected Costs Over Time

The following projections show estimated monthly costs over a 12-month period based on different growth patterns:

Base monthly cost calculation:

| Service | Monthly Cost |
|---------|-------------|
| AWS Glue ETL Jobs | $0.44 |
| **Total Monthly Cost** | **$0** |

| Growth Pattern | Month 1 | Month 3 | Month 6 | Month 12 |
|---------------|---------|---------|---------|----------|
| Steady | $0/mo | $0/mo | $0/mo | $0/mo |
| Moderate | $0/mo | $0/mo | $0/mo | $0/mo |
| Rapid | $0/mo | $0/mo | $0/mo | $1/mo |

* Steady: No monthly growth (1.0x)
* Moderate: 5% monthly growth (1.05x)
* Rapid: 10% monthly growth (1.1x)

## Detailed Cost Analysis

### Pricing Model

ON DEMAND


### Exclusions

- Data transfer costs between regions
- CloudWatch logging and monitoring costs
- VPC endpoint costs if used
- Development and testing environment costs
- CDK deployment and infrastructure management costs
- React frontend hosting costs (runs locally)
- SSL certificate costs for custom domains
- Backup and disaster recovery costs

### Recommendations

#### Immediate Actions

- Start with low usage scenario to minimize costs during development and testing
- Monitor AWS Glue job execution time and optimize DPU allocation based on actual file sizes
- Use S3 Intelligent Tiering for long-term storage cost optimization
- Implement error handling to avoid unnecessary Glue job retries
- Consider using AWS Glue Flex for variable workloads to reduce costs
#### Best Practices

- Set up CloudWatch alarms for cost monitoring and budget alerts
- Use AWS Cost Explorer to track spending patterns across services
- Implement lifecycle policies for S3 to automatically transition old data to cheaper storage classes
- Consider Reserved Capacity for DynamoDB if usage becomes predictable
- Optimize Lambda function memory allocation based on actual performance requirements
- Use API Gateway caching for frequently accessed endpoints to reduce Lambda invocations



## Cost Optimization Recommendations

### Immediate Actions

- Start with low usage scenario to minimize costs during development and testing
- Monitor AWS Glue job execution time and optimize DPU allocation based on actual file sizes
- Use S3 Intelligent Tiering for long-term storage cost optimization

### Best Practices

- Set up CloudWatch alarms for cost monitoring and budget alerts
- Use AWS Cost Explorer to track spending patterns across services
- Implement lifecycle policies for S3 to automatically transition old data to cheaper storage classes

## Conclusion

By following the recommendations in this report, you can optimize your ETL Pipeline Solution costs while maintaining performance and reliability. Regular monitoring and adjustment of your usage patterns will help ensure cost efficiency as your workload evolves.
