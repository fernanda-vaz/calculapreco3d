import { Suspense } from 'react';
import { Calculator } from '@/features/calculator/Calculator';
import { CalculatorRoute } from '@/features/calculator/CalculatorRoute';

export default function HomePage() {
  return <Suspense fallback={<Calculator />}><CalculatorRoute /></Suspense>;
}
