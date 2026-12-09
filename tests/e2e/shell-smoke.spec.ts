import { expect, test } from '@playwright/test';

test.describe('Phase 3 Learning Experience Smoke', () => {
  test('homepage, learning paths, and concept workspace render without horizontal overflow', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /Learn AWS without getting lost/i }),
    ).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);

    await page.goto('/concepts/aws-global-infrastructure');
    await expect(
      page.getByRole('tab', { name: 'Revise for Exams' }),
    ).toBeVisible();
  });
});

test.describe('Phase 4 Auth & Learner Preview Smoke', () => {
  test('sign-in, profile, dashboard, bookmarks, and admin preview render cleanly without overflow', async ({
    page,
  }) => {
    await page.goto('/auth/sign-in');
    await expect(
      page.getByRole('heading', { name: /Welcome to ConceptsIn5/i }),
    ).toBeVisible();

    await page.goto('/profile');
    await expect(
      page.getByRole('heading', { name: /Profile & Account/i }),
    ).toBeVisible();
    await expect(page.getByText(/Local Preview Mode/i)).toBeVisible();

    await page.goto('/dashboard');
    await expect(
      page.getByRole('heading', { name: /Welcome back,/i }),
    ).toBeVisible();

    await page.goto('/concepts');
    await expect(
      page.getByRole('heading', { name: /All AWS Concepts/i }),
    ).toBeVisible();

    await page.goto('/bookmarks');
    await expect(
      page.getByRole('heading', { name: /Saved Items/i }),
    ).toBeVisible();

    await page.goto('/admin');
    await expect(page.getByText(/Local preview mode:/i)).toBeVisible();

    await page.goto('/admin/taxonomy');
    await expect(
      page.getByRole('heading', { name: /Taxonomy Management/i }),
    ).toBeVisible();

    await page.goto('/admin/questions');
    await expect(
      page.getByRole('heading', { name: /Question Bank Studio/i }),
    ).toBeVisible();

    await page.goto('/admin/labs');
    await expect(
      page.getByRole('heading', { name: /Guided Labs Studio/i }),
    ).toBeVisible();

    await page.goto('/admin/users');
    await expect(
      page.getByRole('heading', { name: /Users & Access Control/i }),
    ).toBeVisible();

    await page.goto('/admin/settings');
    await expect(
      page.getByRole('heading', { name: /Platform Settings/i }),
    ).toBeVisible();

    await page.goto('/practice');
    await expect(
      page.getByRole('heading', { name: /Practice Arena/i }),
    ).toBeVisible();

    await page.goto('/labs');
    await expect(
      page.getByRole('heading', { name: /Guided Hands-On AWS Labs/i }),
    ).toBeVisible();

    await page.goto('/labs/creating-custom-ami-and-launching');
    await expect(
      page.getByText(/Mandatory AWS Cost, Free Tier & Safety Notice/i),
    ).toBeVisible();

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
