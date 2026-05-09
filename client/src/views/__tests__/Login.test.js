import { createLocalVue, shallowMount } from '@vue/test-utils'
import flushPromises from 'flush-promises'
import netlifyIdentity from 'netlify-identity-widget'
import VueRouter from 'vue-router'
import Vuex from 'vuex'
import Login from '../Login'

const localVue = createLocalVue()

localVue.use(Vuex)
localVue.use(VueRouter)

const router = new VueRouter()

// netlifyIdentityの関数を使えるようにする
jest.mock('netlify-identity-widget')

netlifyIdentity.open = jest.fn()
netlifyIdentity.on = jest.fn().mockImplementation((event, callback) => {
  if (event === 'login') {
    callback()
  }
})

describe('Login.vue', () => {
  it('currentUserがログイン済みのとき最後に開いたパスに飛ばすmutationが呼ばれ、lastPageに遷移する', () => {
    const mutations = {
      getCurrentUser: jest.fn(),
      updateLastPage: jest.fn()
    }
    const actions = {
      updateCurrentUser: jest.fn()
    }
    const store = new Vuex.Store({
      state: {
        currentUser: {
          app_metadata: {
            roles: ['gitgateway']
          }
        },
        lastPage: 'edit'
      },
      mutations,
      actions
    })
    const wrapper = shallowMount(Login, {
      localVue,
      router,
      store
    })

    expect(actions.updateCurrentUser).toHaveBeenCalled()
    expect(mutations.updateLastPage).toHaveBeenCalled()
    expect(wrapper.vm.$route.path).toBe(`/${store.state.lastPage}`)
  })

  it('netlify-identity-widgetでログインしたら最後に開いたパスに飛ばすmutationが呼ばれ、lastPageに遷移する', async () => {
    const mutations = {
      getCurrentUser: jest.fn(),
      updateLastPage: jest.fn()
    }
    let updateCurrentUserCallCount = 0
    const actions = {
      updateCurrentUser: jest.fn(({ state }) => {
        updateCurrentUserCallCount += 1
        if (updateCurrentUserCallCount > 1) {
          state.currentUser = {
            app_metadata: {
              roles: ['gitgateway']
            }
          }
        }
      })
    }
    const store = new Vuex.Store({
      state: {
        currentUser: null,
        lastPage: 'edit'
      },
      mutations,
      actions
    })

    const wrapper = shallowMount(Login, {
      localVue,
      router,
      store
    })

    expect(actions.updateCurrentUser).toHaveBeenCalled()
    expect(netlifyIdentity.on).toHaveBeenCalled()
    await flushPromises()
    expect(mutations.updateLastPage).toHaveBeenCalled()
    expect(wrapper.vm.$route.path).toBe(`/${store.state.lastPage}`)
  })

  it('gitgateway roleがないとき権限がないことを表示して遷移しない', async () => {
    const mutations = {
      getCurrentUser: jest.fn(),
      updateLastPage: jest.fn()
    }
    const actions = {
      updateCurrentUser: jest.fn()
    }
    const store = new Vuex.Store({
      state: {
        currentUser: {
          app_metadata: {
            roles: []
          }
        },
        lastPage: 'edit'
      },
      mutations,
      actions
    })
    const testRouter = new VueRouter()
    const push = jest.spyOn(testRouter, 'push')
    const wrapper = shallowMount(Login, {
      localVue,
      router: testRouter,
      store
    })

    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Git Gatewayの権限がありません')
    expect(mutations.updateLastPage).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
  })

  it('遷移する時はログインモーダルが閉じられる', () => {
    const state = {
      lastPage: 'edit',
      files: {}
    }
    const mutations = {
      getCurrentUser: jest.fn(),
      updateLastPage: jest.fn()
    }
    const actions = {
      updateCurrentUser: jest.fn()
    }
    const store = new Vuex.Store({
      state,
      mutations,
      actions
    })

    netlifyIdentity.close = jest.fn()

    const wrapper = shallowMount(Login, {
      localVue,
      router,
      store
    })
    const beforeRouteLeave = wrapper.vm.$options.beforeRouteLeave[0]
    const next = jest.fn()
    beforeRouteLeave.call(wrapper.vm, 'toObj', 'fromObj', next)

    expect(netlifyIdentity.close).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledTimes(1)
  })
})

// todo
// ログイン済みじゃないときのも追加しろ
