import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/swipe',
      name: 'swipe-game',
      // Points directly to our single-page coordinator wrapper shell
      component: () => import('@/views/AceGameView.vue')
    }
  ]
})

export default router
