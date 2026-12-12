import { createApp } from 'vue';
import App from './ui/menu/App.vue';
import { boot } from './app/boot';
import './style.css';

try {
  boot();
  createApp(App).mount('#menu-root');
} catch (e) {
  const ld = document.getElementById('load');
  if (ld) ld.innerHTML = '<b>LAWNWATCH</b><span>IT NEEDS WEBGL 2.</span>';
  throw e;
}
