<template>
  <van-dialog
    v-model:show="visible"
    :title="title"
    :style="{ width: '90%', height: '85vh' }"
    :show-confirm-button="true"
    confirm-button-text="关闭"
  >
    <div class="pdf-viewer-content">
      <VuePdfEmbed v-if="url" :source="url" class="pdf-embed" />
      <van-empty v-else description="自评表加载失败" />
    </div>
  </van-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import VuePdfEmbed from 'vue-pdf-embed'

const props = defineProps({
  show: {
    type: Boolean,
    default: false
  },
  title: {
    type: String,
    default: '自评表预览'
  },
  url: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:show'])

const visible = ref(props.show)

watch(() => props.show, (val) => {
  visible.value = val
})

watch(visible, (val) => {
  emit('update:show', val)
})

const close = () => {
  visible.value = false
}
</script>

<style scoped>
.pdf-viewer-content {
  height: calc(85vh - 96px);
  overflow: auto;
  padding: 16px;
}

.pdf-embed {
  width: 100%;
}
</style>
