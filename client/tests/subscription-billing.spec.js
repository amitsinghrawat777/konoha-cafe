import { expect, test } from '@playwright/test';

const AUTH_USER = {
  id: 'u-admin',
  name: 'ServeOS Admin',
  email: 'admin@serveos.app',
  role: 'admin',
  subscriptionPlan: 'premium',
  subscriptionStatus: 'active',
};

const BASE_SUBSCRIPTION = {
  id: 'sub_1',
  subscriptionId: 'SUB-20260404-0001',
  plan: 'premium',
  status: 'active',
  billingCycle: 'monthly',
  amount: 99,
  currency: 'USD',
  startedAt: '2026-01-01T00:00:00.000Z',
  expiresAt: '2026-05-01T00:00:00.000Z',
  timeLeft: { days: 27, label: '27 days left' },
};

function seedAuth(page) {
  return page.addInitScript((user) => {
    window.__PLAYWRIGHT_TEST_MODE__ = true;
    localStorage.setItem('serveos_token', 'test-token');
    localStorage.setItem('serveos_user', JSON.stringify(user));
  }, AUTH_USER);
}

function mockBillingApis(page, { subscription = BASE_SUBSCRIPTION, invoicesByPage, changePlanReply } = {}) {
  page.route('**/api/subscription', async (route) => {
    if (route.request().method() !== 'GET') {
      return route.continue();
    }

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: subscription }),
    });
  });

  page.route('**/api/subscription/invoices**', async (route) => {
    const url = new URL(route.request().url());
    const pageParam = Number(url.searchParams.get('page') || '1');
    const payload = invoicesByPage?.[pageParam] || {
      data: [],
      pagination: { page: pageParam, totalPages: 1, total: 0, hasPrev: false, hasNext: false },
    };

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, ...payload }),
    });
  });

  page.route('**/api/subscription/change-plan', async (route) => {
    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(changePlanReply || {
        success: true,
        data: {
          status: 'pending_webhook_confirmation',
          message: 'Plan change initiated. The subscription will update after webhook confirmation.',
        },
      }),
    });
  });
}

test.beforeEach(async ({ page }) => {
  await seedAuth(page);
});

test('subscription data renders correctly', async ({ page }) => {
  mockBillingApis(page, {
    invoicesByPage: {
      1: {
        data: [
          {
            id: 'inv_1',
            date: '2026-04-01T00:00:00.000Z',
            plan: 'Premium',
            amount: 99,
            currency: 'USD',
            method: 'Visa •••• 4242',
            type: 'Payment',
          },
        ],
        pagination: { page: 1, totalPages: 1, total: 1, hasPrev: false, hasNext: false },
      },
    },
  });

  await page.goto('/subscription-billing');

  await expect(page.getByRole('heading', { name: 'Subscription & Billing' })).toBeVisible();
  await expect(page.getByText('Active • Premium')).toBeVisible();
  await expect(page.getByText('Visa •••• 4242')).toBeVisible();
  await expect(page.getByText('$99.00')).toBeVisible();
});

test('expiry calculation fallback works', async ({ page }) => {
  mockBillingApis(page, {
    subscription: {
      ...BASE_SUBSCRIPTION,
      expiresAt: '2099-01-01T00:00:00.000Z',
      timeLeft: null,
    },
    invoicesByPage: {
      1: {
        data: [],
        pagination: { page: 1, totalPages: 1, total: 0, hasPrev: false, hasNext: false },
      },
    },
  });

  await page.goto('/subscription-billing');
  await expect(page.getByText(/days left/i)).toBeVisible();
});

test('payment history pagination works', async ({ page }) => {
  mockBillingApis(page, {
    invoicesByPage: {
      1: {
        data: [
          {
            id: 'inv_1',
            date: '2026-03-01T00:00:00.000Z',
            plan: 'Premium',
            amount: 99,
            currency: 'USD',
            method: 'Card',
            type: 'Payment',
          },
        ],
        pagination: { page: 1, totalPages: 2, total: 2, hasPrev: false, hasNext: true },
      },
      2: {
        data: [
          {
            id: 'inv_2',
            date: '2026-02-01T00:00:00.000Z',
            plan: 'Premium',
            amount: 120,
            currency: 'USD',
            method: 'Card',
            type: 'Payment',
          },
        ],
        pagination: { page: 2, totalPages: 2, total: 2, hasPrev: true, hasNext: false },
      },
    },
  });

  await page.goto('/subscription-billing');
  await expect(page.getByText('$99.00')).toBeVisible();

  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('$120.00')).toBeVisible();
  await expect(page.getByText('Showing page 2 of 2')).toBeVisible();
});

test('upgrade button triggers flow', async ({ page }) => {
  mockBillingApis(page, {
    invoicesByPage: {
      1: {
        data: [],
        pagination: { page: 1, totalPages: 1, total: 0, hasPrev: false, hasNext: false },
      },
    },
    changePlanReply: {
      success: true,
      data: {
        status: 'pending_webhook_confirmation',
        message: 'Plan change initiated. The subscription will update after webhook confirmation.',
      },
    },
  });

  await page.goto('/subscription-billing');
  await page.getByRole('button', { name: 'Change plan or upgrade' }).click();
  await expect(page.getByText('Plan change initiated. The subscription will update after webhook confirmation.')).toBeVisible();
});

test('trial badge shows correctly', async ({ page }) => {
  mockBillingApis(page, {
    subscription: {
      ...BASE_SUBSCRIPTION,
      plan: 'trial',
      status: 'trialing',
      amount: 0,
      timeLeft: { days: 10, label: '10 days left' },
    },
    invoicesByPage: {
      1: {
        data: [],
        pagination: { page: 1, totalPages: 1, total: 0, hasPrev: false, hasNext: false },
      },
    },
  });

  await page.goto('/subscription-billing');
  await expect(page.getByText(/^Trial$/).first()).toBeVisible();
});
