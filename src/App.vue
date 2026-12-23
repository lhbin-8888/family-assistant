<script>
import { initCloud } from './utils/cloud'

export default {
  onLaunch() {
    initCloud()
  }
}
</script>

<template>
  <view class="app-root">
    <slot />
  </view>
</template>

<style>
.app-root {
  min-height: 100vh;
}
</style>
