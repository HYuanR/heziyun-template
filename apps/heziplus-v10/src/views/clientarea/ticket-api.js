import { clientRequest } from '/api/clientarea.js'

export const ticketApi = {
    list: (params, options = {}) => clientRequest('/ticket', { ...options, params }),
    statuses: options => clientRequest('/ticket/status', options),
    types: options => clientRequest('/ticket/type', options),
    config: options => clientRequest('/ticket/config', options),
    detail: (id, options) => clientRequest(`/ticket/${encodeURIComponent(id)}`, options),
    create: (data, options = {}) => clientRequest('/ticket', { ...options, method: 'post', data }),
    reply: (id, data, options = {}) => clientRequest(`/ticket/${encodeURIComponent(id)}/reply`, { ...options, method: 'post', data }),
    urge: (id, options = {}) => clientRequest(`/ticket/${encodeURIComponent(id)}/urge`, { ...options, method: 'put' }),
    close: (id, options = {}) => clientRequest(`/ticket/${encodeURIComponent(id)}/close`, { ...options, method: 'put' }),
    departmentHosts: (id, params, options = {}) => clientRequest(`/ticket/department/${encodeURIComponent(id)}/host`, { ...options, params }),
    hosts: (params, options = {}) => clientRequest('/host', { ...options, params }),
    upload(file, options = {}) {
        const data = new FormData()
        data.append('file', file)
        return clientRequest('/upload', { timeout: 0, ...options, method: 'post', data })
    },
    download: (data, options = {}) => clientRequest('/ticket/download', { timeout: 0, ...options, method: 'post', data, responseType: 'blob' }),
}
