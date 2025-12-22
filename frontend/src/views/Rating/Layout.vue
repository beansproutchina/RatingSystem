<template>
  <div class="rating-layout">
    <router-view />
  </div>
</template>

<script setup>
</script>

<style scoped>
.rating-layout {
  min-height: 100vh;
  width: 100%;
  /* 禁用下拉刷新 */
  overscroll-behavior-y: contain;
  /* 禁用文本选择和长按菜单 */
  user-select: none;
  -webkit-user-select: none;
  -webkit-touch-callout: none;
}

/* 允许输入框和文本域可以选择文本 */
.rating-layout :deep(input),
.rating-layout :deep(textarea) {
  user-select: text;
  -webkit-user-select: text;
}
</style>
