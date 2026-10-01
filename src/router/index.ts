import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import NotFoundView from '../views/NotFoundView.vue'
import CanastaView from '../views/CanastaView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/ace',
      name: 'ace-game',
      component: () => import('@/views/AceGameView.vue')
    },
    {
      path: '/canasta',
      name: 'score-canasta',
      component: CanastaView
    },
    {
      path: '/swipe',
      redirect: to => ({
        name: 'ace-game',
        query: { pad: to.query.pad || to.query.mode || 'swipe' }
      })
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView
    }
  ]
})

export default router
