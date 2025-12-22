import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/rating'
  },
  {
    path: '/rating',
    component: () => import('../views/Rating/Layout.vue'),
    children: [
      {
        path: '',
        name: 'RatingLogin',
        component: () => import('../views/Rating/Login.vue')
      },
      {
        path: 'select',
        name: 'RatingSelect',
        component: () => import('../views/Rating/Select.vue')
      },
      {
        path: 'platform/:name',
        name: 'RatingPlatform',
        component: () => import('../views/Rating/Platform.vue')
      },
      {
        path: 'person/:id',
        name: 'RatingPerson',
        component: () => import('../views/Rating/Person.vue')
      }
    ]
  },
  {
    path: '/admin/login',
    name: 'AdminLogin',
    component: () => import('../views/Admin/Login.vue')
  },
  {
    path: '/admin',
    component: () => import('../views/Admin/Layout.vue'),
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/admin/judges'
      },
      {
        path: 'judges',
        name: 'AdminJudges',
        component: () => import('../views/Admin/Judges.vue')
      },
      {
        path: 'overview',
        name: 'AdminOverview',
        component: () => import('../views/Admin/Overview.vue')
      },
      {
        path: 'details',
        name: 'AdminDetails',
        component: () => import('../views/Admin/Details.vue')
      },
      {
        path: 'export',
        name: 'AdminExport',
        component: () => import('../views/Admin/Export.vue')
      },
      {
        path: 'reset',
        name: 'AdminReset',
        component: () => import('../views/Admin/Reset.vue')
      },
      {
        path: 'about',
        name: 'AdminAbout',
        component: () => import('../views/Admin/About.vue')
      },
      {
        path: 'archives',
        name: 'AdminArchives',
        component: () => import('../views/Admin/Archives.vue')
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 路由守卫 - 管理端登录验证
router.beforeEach((to, from, next) => {
  // 检查是否需要管理员权限
  if (to.matched.some(record => record.meta.requiresAuth)) {
    const isAuthenticated = sessionStorage.getItem('adminAuth') === 'true'
    if (!isAuthenticated) {
      // 未登录，跳转到登录页
      next('/admin/login')
    } else {
      next()
    }
  } else {
    next()
  }
})

export default router
