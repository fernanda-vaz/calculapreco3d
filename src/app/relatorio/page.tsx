import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ReportLoading, ReportRoute } from '../../components/report/ReportRoute';

export const metadata: Metadata = {
  title: 'Relatório de preços',
};

export default function ReportPage() {
  return <Suspense fallback={<ReportLoading />}><ReportRoute /></Suspense>;
}
