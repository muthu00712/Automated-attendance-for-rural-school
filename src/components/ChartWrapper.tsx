'use client';

import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartOptions
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';

// Register Chart.js modules
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface ChartProps {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string;
    borderWidth?: number;
    fill?: boolean;
    tension?: number;
  }[];
  title?: string;
  height?: number;
}

export function LineChart({ labels, datasets, height = 240 }: ChartProps) {
  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: 'currentColor',
          font: { family: 'inherit', size: 12 },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: { color: 'currentColor' }
      },
      x: {
        grid: { display: false },
        ticks: { color: 'currentColor' }
      }
    }
  };

  const chartData = {
    labels,
    datasets: datasets.map(ds => ({
      fill: true,
      tension: 0.3,
      borderWidth: 2,
      ...ds
    }))
  };

  return (
    <div style={{ height: `${height}px`, width: '100%' }}>
      <Line data={chartData} options={options} />
    </div>
  );
}

export function BarChart({ labels, datasets, height = 240 }: ChartProps) {
  const options: ChartOptions<'bar'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: 'currentColor',
          font: { family: 'inherit', size: 12 },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: { color: 'currentColor' }
      },
      x: {
        grid: { display: false },
        ticks: { color: 'currentColor' }
      }
    }
  };

  const chartData = {
    labels,
    datasets: datasets.map(ds => ({
      borderRadius: 6,
      borderWidth: 0,
      ...ds
    }))
  };

  return (
    <div style={{ height: `${height}px`, width: '100%' }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}

export function DoughnutChart({ labels, datasets, height = 200 }: ChartProps) {
  const options: ChartOptions<'doughnut'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          color: 'currentColor',
          font: { family: 'inherit', size: 12 },
        },
      },
    },
    cutout: '70%',
  };

  const chartData = {
    labels,
    datasets: datasets.map(ds => ({
      borderWidth: 0,
      ...ds
    }))
  };

  return (
    <div style={{ height: `${height}px`, width: '100%' }}>
      <Doughnut data={chartData} options={options} />
    </div>
  );
}
