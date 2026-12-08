import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { TraditionalVsCloudDiagram } from '@/components/diagrams/TraditionalVsCloudDiagram';
import { CloudServiceModelsDiagram } from '@/components/diagrams/CloudServiceModelsDiagram';
import { IamAccessFlowDiagram } from '@/components/diagrams/IamAccessFlowDiagram';
import { ElbAsgFlowDiagram } from '@/components/diagrams/ElbAsgFlowDiagram';
import {
  getPublishedConceptBySlug,
  listPublishedConcepts,
  searchPublishedContent,
} from '@/modules/learning/learning.service';

describe('Original interactive diagrams', () => {
  it('allows switching cloud service models and IAM/ELB simulation states', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <TraditionalVsCloudDiagram />
        <CloudServiceModelsDiagram />
        <IamAccessFlowDiagram />
        <ElbAsgFlowDiagram />
      </div>,
    );

    await user.click(screen.getByRole('button', { name: 'SaaS' }));
    expect(screen.getByText(/Provider delivers the application/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Authenticated, Missing Policy Permission' }),
    );
    expect(screen.getByText(/Denied at Authorization/i)).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /Simulate Traffic Spike/i }),
    );
    expect(screen.getByText(/EC2 #3 \(AZ-C\)/i)).toBeInTheDocument();
  });
});

describe('Learning service & public API contracts', () => {
  it('excludes editorial_draft concepts from published listings and search', async () => {
    const published = await listPublishedConcepts({});
    const slugs = published.items.map((c) => c.slug);

    expect(slugs).toContain('traditional-vs-cloud-and-virtualization');
    expect(slugs).toContain('aws-global-infrastructure');
    expect(slugs).toContain('aws-iam-access-management');
    expect(slugs).not.toContain('amazon-ec2');

    await expect(getPublishedConceptBySlug('amazon-ec2', 'understand')).rejects.toThrow();

    const searchRes = await searchPublishedContent({ q: 'IAM' });
    expect(searchRes.some((item) => item.slug === 'aws-iam-access-management')).toBe(true);
  });

  it('serves GET /api/v1/search and GET /api/v1/concepts/[slug] cleanly', async () => {
    const { GET: searchGet } = await import('@/app/api/v1/search/route');
    const searchReq = new NextRequest('http://localhost:3000/api/v1/search?q=Free%20Tier');
    const searchRes = await searchGet(searchReq);
    const searchJson = await searchRes.json();

    expect(searchRes.status).toBe(200);
    expect(searchJson.data.items.length).toBeGreaterThan(0);

    const { GET: conceptGet } = await import('@/app/api/v1/concepts/[slug]/route');
    const conceptReq = new NextRequest(
      'http://localhost:3000/api/v1/concepts/aws-global-infrastructure?mode=revise',
    );
    const conceptRes = await conceptGet(conceptReq, {
      params: Promise.resolve({ slug: 'aws-global-infrastructure' }),
    });
    const conceptJson = await conceptRes.json();

    expect(conceptRes.status).toBe(200);
    expect(conceptJson.data.mode).toBe('revise');
    expect(conceptJson.data.concept.slug).toBe('aws-global-infrastructure');
  });
});
