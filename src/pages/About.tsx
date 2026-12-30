import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default function About() {
  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">About MedFusion</h1>
      <Card>
        <CardHeader><CardTitle>Project Overview</CardTitle></CardHeader>
        <CardContent className="space-y-4 text-slate-600">
          <p><strong>Project:</strong> MedFusion, a late-fusion multimodal AI diagnostic engine with a doctor dashboard.</p>
          <p><strong>Team:</strong> Aayush Kumar Maijorwar and Aditya Kumar Gupta</p>
          <p><strong>Guide:</strong> Shweta Kharya</p>
          <p><strong>Institute:</strong> BIT Durg, Minor Project, Phase I, CSE (AI), 5th Semester</p>
          <hr className="my-4" />
          <h3 className="font-semibold text-slate-900">The Problem</h3>
          <p>Diagnosis is fragmented, and so are the AI tools built for it. Current AI offers isolated tools, lacks multi-modal integration, and is not confidence-driven.</p>
          <h3 className="font-semibold text-slate-900">The Goal</h3>
          <p>Reliable and explainable diagnosis that supports clinical decision making, builds trust, and reduces diagnostic errors.</p>
          <h3 className="font-semibold text-slate-900">What's Actually Built</h3>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Tuberculosis:</strong> EfficientNet-B0 on chest X-ray images.</li>
            <li><strong>Malaria:</strong> ResNet18 on blood-smear cell images.</li>
            <li><strong>Diabetes:</strong> XGBoost on lab (HbA1c, blood glucose) and clinical data, combined via late fusion.</li>
            <li><strong>Hypertension:</strong> a clinical risk proxy (age, BMI, heart disease, sex, smoking) - not a blood-pressure measurement.</li>
            <li><strong>Late fusion:</strong> each modality's model stays independent; a missing input never becomes a negative result.</li>
            <li><strong>Plain-English narrative:</strong> a deterministic, template-based summary of every result - never a diagnosis, confirmation, or clearance.</li>
          </ul>
          <p className="text-sm text-slate-500 pt-2">
            All models are trained on public datasets and have not been clinically validated.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
