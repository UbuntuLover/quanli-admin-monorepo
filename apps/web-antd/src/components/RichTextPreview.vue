<template>
    <div class="rich-text-preview" v-html="content"></div>
</template>

<script setup lang="ts">
interface Props {
    content?: string;
}

withDefaults(defineProps<Props>(), {
    content: '',
});
</script>

<style scoped>
.rich-text-preview {
    line-height: 1.8;
    color: var(--color-text);
    word-break: break-word;
}

.rich-text-preview :deep(p) {
    margin: 0 0 12px;
}

.rich-text-preview :deep(h1),
.rich-text-preview :deep(h2),
.rich-text-preview :deep(h3),
.rich-text-preview :deep(h4),
.rich-text-preview :deep(h5) {
    margin: 16px 0 8px;
    font-weight: 600;
}

.rich-text-preview :deep(ul),
.rich-text-preview :deep(ol) {
    padding-left: 20px;
    margin: 8px 0 12px;
}

.rich-text-preview :deep(blockquote) {
    margin: 12px 0;
    padding: 8px 12px;
    color: var(--color-text-secondary);
    border-left: 4px solid var(--color-border);
    background: var(--color-bg-elevated);
}
</style>
