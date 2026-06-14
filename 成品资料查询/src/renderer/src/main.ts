import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
import * as Icons from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import App from './App.vue'
import router from './router'
import './styles/global.scss'

dayjs.locale('zh-cn')
const app = createApp(App)
for (const [k, c] of Object.entries(Icons)) app.component(k, c)
app.use(router).use(ElementPlus, { locale: zhCn }).mount('#app')
