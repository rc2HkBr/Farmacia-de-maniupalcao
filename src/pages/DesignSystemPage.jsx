import React from 'react';
import { TransitionsShowcase } from '@/components/TransitionsShowcase';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function DesignSystemPage() {
  return (
    <div className="container typeset-docs" style={{ paddingBlock: '3.5rem 5rem' }}>
      <span className="eyebrow">shadcn/ui</span>
      <h1 className="section-title" style={{ marginTop: '0.5rem', fontSize: 'clamp(2.2rem, 4vw, 3.2rem)' }}>
        Design system
      </h1>
      <p style={{ maxWidth: '62ch', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
        Componentes shadcn/ui instalados no projeto da Vivi Naturalis. O card abaixo é o
        componente <code>card</code> oficial, usando os tokens da marca.
      </p>

      <div style={{ marginTop: '2rem' }}>
        <Card className="max-w-sm">
          <CardHeader>
            <CardTitle>Project Overview</CardTitle>
            <CardDescription>
              Track progress and recent activity for your Vite app.
            </CardDescription>
          </CardHeader>
          <CardContent>
            Your design system is ready. Start building your next component.
          </CardContent>
        </Card>
      </div>

      <TransitionsShowcase />
    </div>
  );
}
