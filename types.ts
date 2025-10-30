import React from 'react';

export enum FieldType {
  TEXT = 'text',
  NUMBER = 'number',
  TEXTAREA = 'textarea',
  PHOTOS = 'photos',
  DATE = 'date',
  SUBHEADER = 'subheader',
}

export interface Photo {
  id: string;
  name: string;
  dataUrl: string;
}

export interface Field {
  id:string;
  label: string;
  type: FieldType;
  value: string | number | Photo[];
  placeholder?: string;
  notes?: string;
  isTable?: boolean;
  columns?: string[];
}

export interface Section {
  id: string;
  title: string;
  fields: Field[];
  isTable?: boolean;
  columns?: string[];
}

export interface Template {
  id: string;
  name: string;
  description: string;
  sections: Section[];
}

export interface Slide {
  id: string;
  title: string;
  data: Section;
}

export interface ChartData {
  chartType: 'pie' | 'bar' | 'line' | 'doughnut';
  labels: string[];
  data: number[];
  title: string;
  backgroundColor?: string[];
  fontColor?: string;
  legendPosition?: 'top' | 'bottom' | 'left' | 'right';
  showDataLabels?: boolean;
}

export interface RecentReport {
  id: string;
  name: string;
  timestamp: number;
}

export interface SlideStyle {
  background?: {
    color?: string;
    pattern?: string;
    imageUrl?: string;
  };
  titleStyle?: React.CSSProperties;
  bodyStyle?: React.CSSProperties;
}

export interface PdfPreviewState {
  activeTheme: any;
  activeFrameId: string;
  frameThickness: number;
}