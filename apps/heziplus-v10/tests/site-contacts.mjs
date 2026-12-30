import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { compileScript, compileTemplate, parse } from 'vue/compiler-sfc'
import { directAction, matchesPlacement, selectContacts, serviceHours } from '../src/site-content/contacts/contactData.js'

const overnight = { id: 'one', zone: 'Asia/Shanghai', hours: [{ days: 'fri', from: '22:30', to: '02:00' }] }
const instant = Date.parse('2026-12-18T17:59:00Z')
assert.equal(serviceHours(overnight, instant).open, true)
assert.equal(serviceHours(overnight, instant + 60000).open, false)
const holiday = { ...overnight, hours: [...overnight.hours, { days: 'date', date: '2026-12-19', closed: true }] }
assert.equal(serviceHours(holiday, instant).open, false)
const lunch = { id:'lunch', hours:[{days:'daily',from:'08:00',to:'12:00'}, {days:'daily',from:'14:00',to:'17:00'}] }
assert.equal(serviceHours(lunch, Date.parse('2026-12-18T05:59:00Z')).next, '12-18 14:00')
assert.equal(serviceHours({ ...lunch, zone: 'America/New_York' }, Date.parse('2026-12-18T14:00:00Z')).open, true)
assert.deepEqual(selectContacts([{ ...holiday, backup:'two' }, { id:'two' }, { id:'three',enabled:false }], ['one','two','three'], instant).map(r => r.id), ['two'])
assert.equal(selectContacts([{ ...holiday, backup:'two' }, { ...holiday, id:'two', backup:'one' }], ['one'], instant).length, 1)
assert.equal(directAction({kind:'phone',value:'+86 (010) 1234-5678',extension:'100'}), 'tel:+8601012345678;ext=100')
assert.equal(directAction({kind:'phone',value:'invalid'}), '')
assert.equal(directAction({kind:'qq',value:'invalid',url:'javascript:alert(1)'}), '')
assert.equal(directAction({kind:'email',value:'help@example.test'}), 'mailto:help@example.test')
assert.equal(directAction({kind:'email',value:'a@example.test?bcc=x'}), '')
assert.equal(matchesPlacement({scope:'include',pages:[{path:'/index.html'}]}, '/', false), true)
assert.equal(matchesPlacement({scope:'exclude',pages:[{path:'/server/'}]}, '/server/example.html', false), false)
assert.equal(matchesPlacement({device:'mobile'}, '/company.html', false), false)
assert.equal(matchesPlacement({enabled:false}, '/company.html', true), false)

const response = data => Promise.resolve({ data:{code:200,data} })
const mock = {
    window:{}, getGroup:()=>response({phone:'400-111,400-222',qq:'12345',wx:'/wx.png'}),
    getLateral:()=>response({list:[{id:8,title:'客服',small_img:'/chat.png',html:JSON.stringify([{
        online_service:[{customer_name:'甲',link:'https://example.test',online_time_number:'8:00 - 19:00',rest_time:'12:00 - 13:00'}]
    }])}]}),
    getCooperate:()=>response([{id:1,name:"甲公司",status:0,img:"/a.png",url:"/index.html"}]),
}
runInNewContext(readFileSync('src/site-content/legacy-contacts.js','utf8'),mock)
const imports = mock.window.HX_IMPORTERS
const directory = await imports.contacts()
assert.equal(directory.items.length,5)
assert.ok(directory.items.every(row => row.enabled === false))
assert.equal(directory.items.at(-1).hours[1].from, '13:00')
assert.equal(imports.siteSidebar, undefined)
assert.equal(imports.siteNavigation, undefined)
const services = await imports.footerServices()
assert.equal(services.items.length, 4)
assert.equal('friends' in services || 'customFriends' in services, false)
assert.equal((await imports.homePartners()).items[0].enabled,false)
assert.equal((await imports.homeAdvantages()).items.length,4)
const darkFooter = await imports.siteFooter()
assert.equal(darkFooter.links.length,22)
assert.equal(darkFooter.links[2].url, '/gamePlan.html')
mock.getTheme = () => response({footer:'2'})
mock.getGroup = () => response({webname:'示例云'})
const whiteFooter = await imports.siteFooter()
assert.equal(whiteFooter.groups[0].title, '示例云计算')
assert.equal(whiteFooter.links[2].url, '/website.html')
const schema = ['contacts','home-brand','notice'].flatMap(name=>JSON.parse(readFileSync('src/site-content/schema/'+name+'.json','utf8')))
for (const section of schema) {
    if (section.importFrom) assert.equal(typeof imports[section.importFrom], 'function')
}
const path = 'src/site-content/contacts/'
for (const filename of [
    ...['HomeBrandItems','choice','choiceTwo','cooperativePartner','cooperativePartnerTwo'].map(name => 'src/components/index/' + name + '.vue'),
    ...readdirSync(path).filter(n => n.endsWith('.vue')).map(name => path + name),
    ...['footer/footer','footer/footerTow','header/header','header/headerTow','header/SiteNotice','sideEdge/contact'].map(file => 'src/components/main/' + file + '.vue')
]) {
    const {descriptor,errors} = parse(readFileSync(filename,'utf8'), {filename})
    assert.deepEqual(errors, [])
    const {bindings} = compileScript(descriptor, {id:filename})
    const result = compileTemplate({filename, id:filename, source:descriptor.template.content, compilerOptions:{bindingMetadata:bindings}})
    assert.deepEqual(result.errors,[])
}
console.log('Contact scheduling, legacy import, navigation, scope and Vue templates OK')
