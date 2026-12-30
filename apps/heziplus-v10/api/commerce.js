import { productRequest as request } from './product.js'
import { clientRequest } from './clientarea.js'

export { getCart, addToCart, updateCart, calcPrice, cartCheckout } from './product.js'

export const getProductDetail = (id, options = {}) => request(`/product/${encodeURIComponent(id)}`, options)
export const updateCartQuantity = (position, qty) => request(`/cart/${encodeURIComponent(position)}/qty`, { method: 'put', data: { qty } })
export const deleteCartItems = positions => request('/cart/batch', { method: 'delete', data: { positions } })
export const productCheckout = data => request('/product/settle', { method: 'post', data })
export const batchProductQuotes = (products, options = {}) => request('/product/config_option/batch', {
    ...options, method: 'post', data: { products },
})
export const applyPromoCode = (data, options = {}) => request('/promo_code/apply', { ...options, method: 'post', data })
export async function getEventPromotions(params, options = {}) {
    const body = await request(`/event_promotion/product/${encodeURIComponent(params.id)}/event_promotion`, { ...options, params, returnBody: true })
    return body.data ?? body
}

export const paymentMethods = (options = {}) => request('/gateway', options)
export const getPaymentOrder = (id, options = {}) => request(`/order/${encodeURIComponent(id)}`, options)
export const getPaymentAccount = (options = {}) => clientRequest('/account', options)
export const paymentStatus = (id, options = {}) => request(`/pay/${encodeURIComponent(id)}/status`, { ...options, returnBody: true })
export const createPayment = data => request('/pay', { method: 'post', data })
export const useBalance = id => request('/credit', { method: 'post', data: { id, use: 1 } })
export const cancelBalance = id => request('/credit', { method: 'post', data: { id, use: 0 } })
export const getCreditDetails = (options = {}) => request('/credit_limit', options)
export const creditPay = data => request('/credit_limit/pay', { method: 'post', data })
export const submitOfflinePayment = id => request(`/order/${encodeURIComponent(id)}/submit_application`, { method: 'post' })
export const submitPaymentProof = ({ id, voucher }) => request(`/order/${encodeURIComponent(id)}/voucher`, { method: 'put', data: { voucher } })
export const changePaymentMethod = id => request(`/order/${encodeURIComponent(id)}/gateway`, { method: 'put' })
export const uploadPaymentProof = (data, options = {}) => request('/upload', { ...options, method: 'post', data })
