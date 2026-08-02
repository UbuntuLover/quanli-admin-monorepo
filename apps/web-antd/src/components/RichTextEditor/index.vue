<template>
    <div class="rich-text-editor" :class="{ disabled: disabled || readonly }">
        <Toolbar
            v-if="!readonly"
            class="editor-toolbar"
            :editor="editorRef"
            :default-config="toolbarConfig"
            mode="default"
        />
        <Editor
            class="editor-content"
            :style="editorStyle"
            :model-value="currentValue"
            :default-config="editorConfig"
            mode="default"
            @on-created="handleCreated"
            @on-change="handleChange"
        />
    </div>
</template>

<script setup lang="ts">
import {computed, nextTick, onBeforeUnmount, shallowRef, watch} from 'vue';
import {Editor, Toolbar} from '@wangeditor/editor-for-vue';
import type {IDomEditor, IEditorConfig, IToolbarConfig} from '@wangeditor/editor';
import '@wangeditor/editor/dist/css/style.css';

interface Props {
    modelValue?: string;
    placeholder?: string;
    height?: number | string;
    readonly?: boolean;
    disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
    modelValue: '',
    placeholder: '请输入内容',
    height: 320,
    readonly: false,
    disabled: false,
});

const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
    (e: 'change', value: string): void;
}>();

const editorRef = shallowRef<IDomEditor | null>(null);

const currentValue = computed(() => props.modelValue || '');

const normalizedHeight = computed(() =>
    typeof props.height === 'number' ? `${props.height}px` : props.height,
);

const editorStyle = computed(() => ({
    minHeight: normalizedHeight.value,
}));

const toolbarConfig: Partial<IToolbarConfig> = {
    toolbarKeys: [
        'headerSelect',
        '|',
        'bold',
        'italic',
        'underline',
        'through',
        '|',
        'bulletedList',
        'numberedList',
        '|',
        'blockquote',
        'insertLink',
        '|',
        'undo',
        'redo',
    ],
};

const editorConfig = computed<Partial<IEditorConfig>>(() => ({
    placeholder: props.placeholder,
    readOnly: props.readonly || props.disabled,
    autoFocus: false,
    scroll: true,
    MENU_CONF: {},
}));

function handleCreated(editor: IDomEditor) {
    editorRef.value = editor;

    nextTick(() => {
        try {
            if (props.readonly || props.disabled) {
                editor.disable();
            } else {
                editor.enable();
            }
        } catch (error) {
            console.error('设置编辑器状态失败:', error);
        }
    });
}

function handleChange(editor: IDomEditor) {
    const html = editor.getHtml();
    emit('update:modelValue', html);
    emit('change', html);
}

watch(
    () => [props.readonly, props.disabled],
    ([readonly, disabled]) => {
        const editor = editorRef.value;
        if (!editor) return;

        try {
            if (readonly || disabled) {
                editor.disable();
            } else {
                editor.enable();
            }
        } catch (error) {
            console.error('切换编辑器可用状态失败:', error);
        }
    },
);

onBeforeUnmount(() => {
    const editor = editorRef.value;
    if (editor) {
        editor.destroy();
    }
});
</script>

<style scoped>
.rich-text-editor {
    border: 1px solid var(--color-border);
    border-radius: 6px;
    overflow: hidden;
    background: var(--color-bg-container);
}

.editor-toolbar {
    border-bottom: 1px solid var(--color-border);
}

:deep(.w-e-bar) {
    background-color: var(--color-bg-container);
}

:deep(.w-e-text-container) {
    min-height: 320px;
}

:deep(.w-e-text-placeholder) {
    color: var(--color-text-secondary);
    font-style: normal;
}

.rich-text-editor.disabled {
    opacity: 0.92;
}
</style>