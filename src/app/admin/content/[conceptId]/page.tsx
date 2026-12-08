import { LessonEditorShell } from '@/components/admin/LessonEditorShell';

export default async function AdminConceptEditorPage({
  params,
}: {
  params: Promise<{ conceptId: string }>;
}) {
  const { conceptId } = await params;
  return <LessonEditorShell conceptId={conceptId} />;
}
