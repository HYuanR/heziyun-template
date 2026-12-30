import { clientRequest } from '/api/clientarea.js'
export const accountApi = {
    account: options => clientRequest('/account',options),
    countries: options => clientRequest('/country',options),
    fields: options => clientRequest('/client_custom_field_value',options),
    save: data => clientRequest('/account',{method:'put',data}),
    change: (path,data,method='put') => clientRequest(`/account/${path}`,{method,data}),
    code: (type,data) => clientRequest(`/${type}/code`,{method:'post',data}),
    certification: options => clientRequest('/certification/info',options),
    wx: options => clientRequest('/mp_weixin_notice/client',options),
    wxPush: status => clientRequest('/mp_weixin_notice/accept_push',{method:'put',data:{status}}),
    oauthUrl: name => clientRequest(`/oauth/${encodeURIComponent(name)}`),
    oauthUnbind: name => clientRequest(`/oauth/unbind/${encodeURIComponent(name)}`,{method:'post'}),
    messages: (params,options={}) => clientRequest('/client_care/mail/list',{...options,params}),
    readMessages: data => clientRequest('/client_care/mail/read',{method:'put',data}),
    deleteMessages: id => clientRequest('/client_care/mail',{method:'delete',params:{id}}),
}
export function customFieldError(field,value) {
    if ((Number(field.required)===1||Number(field.before_settle)===1) && (value===undefined||value===null||String(value).trim()==='')) return 'required'
    if (!value) return ''
    if (field.type==='link') { try { const url=new URL(/^[a-z][a-z\d+.-]*:/i.test(value)?value:`https://${value}`);if(!['http:','https:','ftp:'].includes(url.protocol)||!url.hostname.includes('.'))return 'invalid' }catch{return 'invalid'} }
    if (!['dropdown','tickbox'].includes(field.type)&&field.regexpr) {
        try { const source=String(field.regexpr);const match=source.match(/^\/(.*)\/([gimsuy]*)$/);const regex=match?new RegExp(match[1],match[2].replace('g','')):new RegExp(source);if(!regex.test(String(value)))return 'invalid' }
        catch { return 'invalid' }
    }
    return ''
}
export function certificationStatus(data={}) {
    const company=Number(data.company?.status)||0,person=Number(data.person?.status)||0
    if(Number(data.is_certification)!==1||(company!==1&&person!==1))return company===3||company===4?25:person===3||person===4?15:company===2?40:person===2?45:0
    return company===1?(person===1?30:20):company===2||company===3?26:10
}
export function certificationLabel(data={}) {
    const status=certificationStatus(data)
    return [10,20,26,30].includes(status)?'verified':[15,25].includes(status)?'reviewing':[40,45].includes(status)?'certificationRejected':'unverified'
}
