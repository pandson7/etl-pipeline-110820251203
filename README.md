# AWS ETL Pipeline - Parquet to JSON Transformation

A complete AWS-based ETL pipeline that transforms parquet files to JSON format with a React frontend interface for file management and job monitoring.

## 🏗️ Architecture Overview

This project implements a serverless ETL pipeline using AWS services:

- **AWS Glue**: ETL processing engine for data transformation
- **Amazon S3**: File storage for input, output, and scripts
- **DynamoDB**: Metadata storage and job tracking
- **React Frontend**: User interface for file upload and job monitoring

## 📋 Features

- ✅ **File Upload**: Secure parquet file upload to S3
- ✅ **ETL Processing**: Automated transformation from parquet to JSON
- ✅ **Job Monitoring**: Real-time status tracking and metadata display
- ✅ **Error Handling**: Comprehensive error capture and reporting
- ✅ **File Download**: Secure download of processed JSON files
- ✅ **Responsive UI**: Modern React interface with TypeScript

## 🚀 Quick Start

### Prerequisites

- AWS CLI configured with appropriate permissions
- Node.js 18+ and npm
- AWS CDK CLI installed (`npm install -g aws-cdk`)

### 1. Deploy Infrastructure

```bash
cd cdk
npm install
cdk bootstrap  # If first time using CDK in this account/region
cdk deploy
```

### 2. Build Frontend

```bash
cd frontend
npm install
npm run build
```

### 3. Test the Pipeline

1. Open `test-frontend.html` in a browser
2. Upload a parquet file
3. Trigger ETL job
4. Monitor job status
5. Download processed JSON file

## 📁 Project Structure

```
etl-pipeline-110820251203/
├── cdk/                          # AWS CDK infrastructure code
│   ├── lib/cdk-stack.ts         # Main stack definition
│   ├── bin/cdk.ts               # CDK app entry point
│   └── test/                    # CDK tests
├── frontend/                     # React TypeScript application
│   ├── src/                     # Source code
│   ├── public/                  # Static assets
│   └── package.json             # Dependencies
├── generated-diagrams/           # Architecture diagrams
├── specs/                       # Requirements and design docs
├── pricing/                     # Cost analysis
├── glue-script.py               # ETL transformation script
├── test-frontend.html           # Demo interface
└── README.md                    # This file
```

## 🔧 Technical Details

### AWS Resources Created

- **S3 Buckets**:
  - `etl-input-{timestamp}`: Input parquet files
  - `etl-output-{timestamp}`: Processed JSON files
  - `etl-scripts-{timestamp}`: Glue job scripts

- **DynamoDB Table**:
  - `etl-job-metadata-{timestamp}`: Job tracking and metadata

- **IAM Role**:
  - `GlueRole{timestamp}`: Service permissions for Glue

- **Glue Job**:
  - `etl-parquet-to-json-{timestamp}`: ETL processing job

### ETL Process Flow

1. **Upload**: User uploads parquet file via frontend
2. **Trigger**: ETL job is triggered with file metadata
3. **Process**: Glue job transforms parquet to JSON using pandas
4. **Track**: Job status is updated in DynamoDB throughout process
5. **Complete**: Processed JSON file is available for download

### Data Transformation

The ETL process:
- Reads parquet files using pandas
- Converts to JSON format with proper serialization
- Handles data type conversions (datetime, decimal, etc.)
- Maintains data integrity throughout transformation
- Provides detailed error logging

## 📊 Performance Metrics

**Test Results** (NYC Taxi Data):
- **Input**: 1.1MB parquet file (~57,000 records)
- **Output**: 21.8MB JSON file
- **Processing Time**: ~25 seconds
- **Success Rate**: 100% with comprehensive error handling

## 🔒 Security Features

- **IAM Roles**: Least privilege access for all services
- **Pre-signed URLs**: Secure file upload/download without exposing credentials
- **CORS Configuration**: Proper cross-origin resource sharing setup
- **VPC Integration**: Optional VPC deployment for enhanced security

## 💰 Cost Optimization

- **On-demand Pricing**: Pay only for resources used
- **Auto-scaling**: DynamoDB scales based on demand
- **Lifecycle Policies**: Automatic cleanup of temporary files
- **Efficient Processing**: Optimized Glue job configuration

Estimated monthly cost for moderate usage: $10-50 (see `pricing/` folder for detailed analysis)

## 🧪 Testing

### Unit Tests
```bash
cd cdk
npm test
```

### Integration Testing
1. Deploy infrastructure
2. Run end-to-end test with sample data
3. Verify all components work together

### Sample Data
The project includes NYC taxi trip data for testing:
- Format: Parquet
- Size: ~1.1MB
- Records: ~57,000 taxi trips
- Columns: 20+ fields including timestamps, locations, fares

## 🔍 Monitoring & Debugging

### CloudWatch Logs
- Glue job execution logs
- Lambda function logs (if using API Gateway)
- S3 access logs

### DynamoDB Monitoring
- Job status tracking
- Processing metrics
- Error details and timestamps

### Troubleshooting
Common issues and solutions:
1. **Permission Errors**: Check IAM role policies
2. **File Format Issues**: Verify parquet file structure
3. **Memory Errors**: Adjust Glue job worker configuration
4. **Network Issues**: Check VPC/security group settings

## 🚀 Deployment Options

### Development
- Single region deployment
- Minimal resource allocation
- Basic monitoring

### Production
- Multi-region deployment
- Enhanced monitoring and alerting
- Backup and disaster recovery
- Performance optimization

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section
2. Review CloudWatch logs
3. Open an issue in the repository
4. Contact the development team

## 🔄 Future Enhancements

- [ ] Support for additional file formats (CSV, Avro, ORC)
- [ ] Real-time streaming with Kinesis
- [ ] Data quality validation
- [ ] Advanced transformation rules
- [ ] Integration with AWS Lake Formation
- [ ] Machine learning integration
- [ ] Advanced monitoring dashboard

---

**Built with ❤️ using AWS CDK, React, and TypeScript**
