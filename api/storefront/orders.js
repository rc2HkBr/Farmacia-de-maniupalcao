import { authenticateCustomerRequest } from '../../server/services/profileService.js';
import { listCustomerOrders } from '../../server/services/orders.js';
import { methodNotAllowed, sendJson } from '../../server/utils/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return methodNotAllowed(res, ['GET']);
  }

  const profile = await authenticateCustomerRequest(req);
  if (!profile) {
    return sendJson(res, 401, { error: 'Entre na sua conta para ver seus pedidos.' });
  }

  const orders = await listCustomerOrders({
    email: profile.email,
    phone: profile.phone,
  });

  return sendJson(res, 200, { orders });
}
