<template>
  <div>
    <div
      v-if="permissionError"
      class="uk-alert-danger uk-margin uk-padding-small uk-text-center"
      role="alert"
    >
      Git Gatewayの権限がありません。管理者にgitgateway
      roleの付与を依頼してください。
    </div>
    <div class="uk-position-top uk-text-center">
      誤ってログイン画面を閉じてしまった場合は、ブラウザを再読み込みしてください。(CTRL+R
      or F5)
    </div>
  </div>
</template>

<script lang="ts">
import netlifyIdentity from 'netlify-identity-widget'

import Vue from 'vue'

import { StateTypedVueConstructor } from '../extended'

interface Data {
  permissionError: boolean
}

export default (Vue as StateTypedVueConstructor).extend({
  name: 'login',
  data(): Data {
    return {
      permissionError: false
    }
  },
  async mounted() {
    this.$store.dispatch('updateCurrentUser')

    if (this.$store.state.currentUser != null) {
      this.pushLastPageIfAllowed()
      return
    }

    netlifyIdentity.on('login', async () => {
      await this.$store.dispatch('updateCurrentUser')
      this.pushLastPageIfAllowed()
    })

    netlifyIdentity.open()
  },

  methods: {
    hasGitGatewayRole(): boolean {
      const currentUser = this.$store.state.currentUser as any
      const roles =
        currentUser != null && currentUser.app_metadata != null
          ? currentUser.app_metadata.roles
          : undefined
      return Array.isArray(roles) && roles.includes('gitgateway')
    },

    pushLastPageIfAllowed(): void {
      if (!this.hasGitGatewayRole()) {
        this.permissionError = true
        return
      }

      this.permissionError = false
      this.$store.commit('updateLastPage')
      const path = `/${this.$store.state.lastPage}`
      if (this.$route.path !== path) {
        this.$router.push(path)
      }
    }
  },

  beforeRouteLeave(to, from, next) {
    netlifyIdentity.close()
    next()
  }
})
</script>
