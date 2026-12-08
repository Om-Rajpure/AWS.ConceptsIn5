import { PracticeSessionRunner } from '@/components/practice/PracticeSessionRunner';

export const metadata = {
  title: 'Practice Session',
};

export default async function PracticeSessionPage({
  params,
}: {
  params: Promise<{ setSlug: string }>;
}) {
  const { setSlug } = await params;
  return <PracticeSessionRunner sessionSlugOrId={setSlug} />;
}
