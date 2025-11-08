import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

interface JobStatus {
  jobId: string;
  fileName: string;
  status: string;
  createdAt: string;
  completedAt?: string;
  errorMessage?: string;
  outputLocation?: string;
}

const API_BASE_URL = 'https://your-api-gateway-url.execute-api.us-east-1.amazonaws.com/prod';

function App() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [jobId, setJobId] = useState<string>('');
  const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.name.endsWith('.parquet')) {
      setSelectedFile(file);
      setMessage('');
    } else {
      setMessage('Please select a .parquet file');
      setSelectedFile(null);
    }
  };

  const uploadFile = async () => {
    if (!selectedFile) return;

    setLoading(true);
    setMessage('Uploading file...');

    try {
      // Get upload URL
      const response = await axios.post(`${API_BASE_URL}/upload`, {
        fileName: selectedFile.name
      });

      const { uploadUrl, jobId: newJobId } = response.data;
      setJobId(newJobId);

      // Upload file to S3
      await axios.put(uploadUrl, selectedFile, {
        headers: {
          'Content-Type': 'application/octet-stream'
        }
      });

      setMessage('File uploaded successfully!');
    } catch (error) {
      setMessage('Error uploading file: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const startETLJob = async () => {
    if (!jobId || !selectedFile) return;

    setLoading(true);
    setMessage('Starting ETL job...');

    try {
      await axios.post(`${API_BASE_URL}/jobs`, {
        jobId,
        fileName: selectedFile.name
      });

      setMessage('ETL job started successfully!');
      checkJobStatus();
    } catch (error) {
      setMessage('Error starting ETL job: ' + (error as Error).message);
      setLoading(false);
    }
  };

  const checkJobStatus = async () => {
    if (!jobId) return;

    try {
      const response = await axios.get(`${API_BASE_URL}/jobs/${jobId}`);
      setJobStatus(response.data);

      if (response.data.status === 'RUNNING') {
        setTimeout(checkJobStatus, 5000); // Check again in 5 seconds
      } else {
        setLoading(false);
        if (response.data.status === 'SUCCEEDED') {
          setMessage('ETL job completed successfully!');
        } else if (response.data.status === 'FAILED') {
          setMessage('ETL job failed: ' + response.data.errorMessage);
        }
      }
    } catch (error) {
      setMessage('Error checking job status: ' + (error as Error).message);
      setLoading(false);
    }
  };

  const downloadResult = async () => {
    if (!jobId) return;

    try {
      const response = await axios.get(`${API_BASE_URL}/download/${jobId}`);
      const { downloadUrl } = response.data;

      // Create a temporary link to download the file
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `${jobId}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setMessage('Download started!');
    } catch (error) {
      setMessage('Error downloading file: ' + (error as Error).message);
    }
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>ETL Pipeline - Parquet to JSON</h1>
        
        <div className="upload-section">
          <h2>1. Upload Parquet File</h2>
          <input
            type="file"
            accept=".parquet"
            onChange={handleFileSelect}
            disabled={loading}
          />
          {selectedFile && (
            <div>
              <p>Selected: {selectedFile.name}</p>
              <button onClick={uploadFile} disabled={loading}>
                Upload File
              </button>
            </div>
          )}
        </div>

        <div className="etl-section">
          <h2>2. Start ETL Job</h2>
          <button 
            onClick={startETLJob} 
            disabled={!jobId || loading}
          >
            Start ETL Processing
          </button>
        </div>

        <div className="status-section">
          <h2>3. Job Status</h2>
          {jobStatus && (
            <div className="status-card">
              <p><strong>Job ID:</strong> {jobStatus.jobId}</p>
              <p><strong>File:</strong> {jobStatus.fileName}</p>
              <p><strong>Status:</strong> {jobStatus.status}</p>
              <p><strong>Created:</strong> {new Date(jobStatus.createdAt).toLocaleString()}</p>
              {jobStatus.completedAt && (
                <p><strong>Completed:</strong> {new Date(jobStatus.completedAt).toLocaleString()}</p>
              )}
              {jobStatus.errorMessage && (
                <p><strong>Error:</strong> {jobStatus.errorMessage}</p>
              )}
            </div>
          )}
        </div>

        <div className="download-section">
          <h2>4. Download Results</h2>
          <button 
            onClick={downloadResult} 
            disabled={!jobStatus || jobStatus.status !== 'SUCCEEDED'}
          >
            Download JSON File
          </button>
        </div>

        {message && (
          <div className={`message ${message.includes('Error') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}

        {loading && <div className="loading">Processing...</div>}
      </header>
    </div>
  );
}

export default App;
