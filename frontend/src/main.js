import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import Vant from 'vant'
import 'vant/lib/index.css'
import App from './App.vue'
import router from './router'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)
app.use(ElementPlus)
app.use(Vant)
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
app.use(router)
app.mount('#app')

// 注册 Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(registration => {
        console.log('SW registered:', registration)
      })
      .catch(error => {
        console.log('SW registration failed:', error)
      })
  })
}

const wakeLock = ()=>{
  if ('wakeLock' in window.navigator) {
    window.navigator.wakeLock.request('screen').then(lock => {
      console.log('Wake Lock is active now.');
      lock.release().then(() => {
        console.log('Wake Lock is released.');
      });
    });
  }
}

wakeLock()
document.addEventListener('visibilitychange', function() {
  if (document.visibilityState === 'visible') {
    wakeLock()
  }
});