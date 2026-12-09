import { createApp } from 'vue'
import router from './router'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'
import './admin.css'
import App from './App.vue'

createApp(App).use(router).mount('#app')
