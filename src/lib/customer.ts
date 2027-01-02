/**
 * Customer auth + account data (Medusa v2 auth + customer + orders).
 * Registration/login use the emailpass auth provider; the SDK stores the JWT.
 */
import { sdk } from './medusa';

export async function register(input: {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
  company_name?: string;
  metadata?: Record<string, unknown>;
}) {
  // 1) obtain a registration token, 2) create the customer, 3) log in.
  const token = await sdk.auth.register('customer', 'emailpass', {
    email: input.email,
    password: input.password,
  });
  await sdk.store.customer.create(
    {
      email: input.email,
      first_name: input.first_name,
      last_name: input.last_name,
      company_name: input.company_name,
      metadata: input.metadata,
    },
    {},
    { Authorization: `Bearer ${token}` },
  );
  await sdk.auth.login('customer', 'emailpass', {
    email: input.email,
    password: input.password,
  });
  return getCurrentCustomer();
}

export async function login(email: string, password: string) {
  await sdk.auth.login('customer', 'emailpass', { email, password });
  return getCurrentCustomer();
}

export async function logout() {
  await sdk.auth.logout();
}

export async function getCurrentCustomer() {
  try {
    const { customer } = await sdk.store.customer.retrieve();
    return customer;
  } catch {
    return null;
  }
}

export async function listOrders() {
  try {
    const res: any = await sdk.store.order.list({ limit: 50, order: '-created_at' });
    return res.orders || [];
  } catch {
    return [];
  }
}
