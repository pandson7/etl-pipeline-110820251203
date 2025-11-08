#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { EtlPipelineStack110820251203 } from '../lib/cdk-stack';

const app = new cdk.App();
new EtlPipelineStack110820251203(app, 'EtlPipelineStack110820251203', {});
