import { createRouter, createWebHashHistory } from 'vue-router'
export default createRouter({
  history: createWebHashHistory(),
  routes: [{
    path: '/', component: () => import('../views/LayoutView.vue'), redirect: '/home',
    children: [
      { path: 'home', name: 'Home', component: () => import('../views/QueryView.vue'), meta: { title: '产品列表' } }
    ]
  }]
})
