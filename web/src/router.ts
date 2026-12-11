import { createRouter, createWebHashHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'dashboard', component: () => import('./views/DashboardView.vue'), meta: { title: '总览' } },
    { path: '/market', name: 'market', component: () => import('./views/MarketView.vue'), meta: { title: '市场行情' } },
    { path: '/market/:id', name: 'item', component: () => import('./views/ItemDetailView.vue'), meta: { title: '物品详情' } },
    { path: '/maps', name: 'maps', component: () => import('./views/MapsView.vue'), meta: { title: '地图密码' } },
    { path: '/maps/:id', name: 'map', component: () => import('./views/MapDetailView.vue'), meta: { title: '地图详情' } },
    { path: '/codes', name: 'codes', component: () => import('./views/CodesView.vue'), meta: { title: '每日密码' } },
    { path: '/watchlist', name: 'watchlist', component: () => import('./views/WatchlistView.vue'), meta: { title: '关注列表' } },
    { path: '/about', name: 'about', component: () => import('./views/AboutView.vue'), meta: { title: '数据说明' } },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})

router.afterEach((to) => {
  const title = (to.meta.title as string | undefined) ?? '总览'
  document.title = `${title} · 三角洲行情雷达`
})
