import { Suspense } from 'react';
import { Calculator } from '../components/calculator/Calculator';
import { CalculatorRoute } from '../components/calculator/CalculatorRoute';

export default function HomePage() {
  return <Suspense fallback={<Calculator />}><CalculatorRoute /></Suspense>;
}
