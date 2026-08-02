import type {RouteRecordRaw} from 'vue-router';


const routes: RouteRecordRaw[] = [
    {
        name: 'DisclaimerManagement',
        path: '/disclaimer',
        redirect: '/disclaimer/list',
        meta: {
            icon: 'lucide:file-text',
            order: 30,
            title: '协议中心',
        },
        children: [
            {
                name: 'DisclaimerList',
                path: '/disclaimer/list',
                component: () => import('#/views/disclaimer/list/index.vue'),
                meta: {
                    icon: 'lucide:list',
                    keepAlive: true,
                    title: '文档列表',
                },
            },
            {
                name: 'DisclaimerCreate',
                path: '/disclaimer/create',
                component: () => import('#/views/disclaimer/create/index.vue'),
                meta: {
                    title: '创建协议',
                    hideInMenu: true,
                },
            },
            {
                name: 'DisclaimerDetail',
                path: '/disclaimer/detail/:id',
                component: () => import('#/views/disclaimer/detail/index.vue'),
                meta: {
                    title: '协议详情',
                    hideInMenu: true,
                },
            },
        ],
    },
];


export default routes;
