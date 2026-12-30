<script setup>
import '@/static/css/import.css'
import axios from 'axios'
import { computed, ref, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { withTraditional } from '@/i18n/traditional.js'
import { useSiteSection } from '@/site-content/useSiteSection.js'
import { heroStyle } from '@/site-content/marketing/content.js'
import ContentRows from '@/site-content/marketing/ContentRows.vue'

const page = useSiteSection('document')
const { t } = useI18n({ messages: withTraditional({
    'zh-CN': { docs: { results: '找到 {count} 篇文档', none: '没有匹配的文档，请尝试其他关键词。', empty: '暂无公开文档。', clear: '查看全部文档', retry: '重新加载' } },
    'en-US': { docs: { results: 'Results: {count}', none: 'No results. Try a different keyword.', empty: 'No documentation available.', clear: 'View all articles', retry: 'Retry' } },
}) })
const loading = ref(false)
const failed = ref(false)
const searchKeyword = ref('')
const applied = ref('')
const results = ref(null)
const file = ref([])
const excerpt = item => String(item.summary || item.description || item.abstract || item.intro || '')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 130)
const count = computed(() => file.value.reduce((sum, group) => sum + group.helps.length, 0))
let request = 0
async function handleSearch(scroll = true) {
    const version = ++request
    const keyword = searchKeyword.value.trim()
    loading.value = true
    failed.value = false
    try {
        const { data } = await axios.get('/console/v1/help', { params: keyword ? { keywords: keyword } : {} })
        if (version !== request) return
        if (!Array.isArray(data?.data?.list)) throw new Error('Invalid help list')
        const groups = data.data.list.filter(group => Array.isArray(group.helps))
        const marked = keyword && groups.some(group => group.helps.some(help => 'search' in help))
        file.value = groups.map(group => ({
            ...group,
            helps: marked ? group.helps.filter(help => [true, 1, '1'].includes(help.search)) : group.helps,
        })).filter(group => group.helps.length)
        applied.value = keyword
    } catch {
        if (version === request) failed.value = true
    } finally {
        if (version === request) {
            loading.value = false
            if (scroll) {
                await nextTick()
                const first = results.value?.querySelector('.matched')
                const target = first || results.value
                target?.scrollIntoView({ behavior: 'smooth', block: first ? 'center' : 'start' })
                if (first) {
                    first.classList.add('click-highlight')
                    setTimeout(() => first.classList.remove('click-highlight'), 1000)
                }
            }
        }
    }
}
function clearSearch() {
    searchKeyword.value = ''
    handleSearch()
}
handleSearch(false)
</script>

<template>


    <!-- banner图 -->
    <div class="Heziyun-banners" :style="heroStyle(page)">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-banner-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ page.title || $t('doc.bannerTitle') }}</span>
                <p v-intersect="{ class: 'bottom-top', delay: 100 }">
                    {{ page.intro || $t('doc.bannerDesc') }}
                </p>
                <div class="Heziyun-search" v-intersect="{ class: 'bottom-top', delay: 200 }">
                    <svg t="1766354120215" class="icon" viewBox="0 0 1024 1024" version="1.1"
                        xmlns="http://www.w3.org/2000/svg" p-id="18887" width="128" height="128">
                        <path
                            d="M802.133333 770.438095l-121.904762-121.904762c42.666667-47.542857 68.266667-109.714286 68.266667-177.980952 0-147.504762-120.685714-268.190476-268.190476-268.190476s-268.190476 120.685714-268.190476 268.190476 120.685714 268.190476 268.190476 268.190476c57.295238 0 110.933333-18.285714 154.819048-48.761905l124.342857 124.342858 42.666666-43.885715zM273.066667 470.552381c0-114.590476 92.647619-207.238095 207.238095-207.238095s207.238095 92.647619 207.238095 207.238095-92.647619 207.238095-207.238095 207.238095-207.238095-92.647619-207.238095-207.238095z"
                            fill="#8a8a8a" p-id="18888"></path>
                    </svg>
                    <input type="text" :aria-label="$t('doc.searchButton')" :placeholder="page.placeholder || $t('doc.searchPlaceholder')" v-model="searchKeyword"
                        @keyup.enter="handleSearch()" @keydown.esc="clearSearch" />
                    <a-button type="primary" :loading="loading" @click="handleSearch()">{{
                        $t('doc.searchButton') }}</a-button>
                </div>
            </div>
        </div>
    </div>

    <ContentRows v-if="!applied || (!loading && !count)" :rows="page.tasks" selectable />

    <!-- 文档列表 -->
    <div ref="results" class="Heziyun-file Heziyun-padding" :aria-busy="loading">
        <div class="Heziyun-defaultWidth">
            <div class="Heziyun-commodity-title">
                <span v-intersect="{ class: 'bottom-top', delay: 0 }">{{ page.listTitle || $t('doc.contentTitle')
                }}</span>
                <p></p>
            </div>
            <div v-if="!loading && (applied || failed || !count)" class="doc-summary" role="status">
                <template v-if="failed">
                    {{ $t('request.failed') }}
                    <a-button @click="handleSearch()">{{ t('docs.retry') }}</a-button>
                </template>
                <template v-else-if="applied">
                    <span>“{{ applied }}” · {{ count ? t('docs.results', { count }) : t('docs.none') }}</span>
                    <a-button @click="clearSearch">{{ t('docs.clear') }}</a-button>
                </template>
                <span v-else>{{ t('docs.empty') }}</span>
            </div>
            <div v-if="!failed" class="Heziyun-file-list" :class="{ 'search-results': applied }">
                <div class="Heziyun-item" v-for="(item, index) in file" :key="item.id" v-show="item.helps.length !== 0"
                    v-intersect="{ class: 'bottom-top', delay: index * 20 }">
                    <div class="Heziyun-item-title">
                        {{ item.name }}
                    </div>
                    <div class="Heziyun-grit">
                        <a-tooltip :content="items.title" v-for="items in item.helps" :key="items.id">
                            <a :href="`/help/${items.id}.html`" :class="{ matched: applied }">
                                <span>{{ items.title }}<small v-if="applied && excerpt(items)">{{ excerpt(items) }}</small></span>
                                <svg width="16" height="16" viewBox="0 0 16 16" fill="none"
                                    xmlns="http://www.w3.org/2000/svg" class="icon_1FkWL">
                                    <path d="M2 9h12l-3.429-4" stroke="#2C5EFF" stroke-linecap="round"
                                        stroke-linejoin="round"></path>
                                </svg>
                            </a>
                        </a-tooltip>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <ContentRows :contacts="page.contacts" />
</template>

<style>
@import "@/static/font/font.css";

.Heziyun-file { scroll-margin-top: 80px; }
.search-results small { display:block; margin-top:4px; font-size:14px; color:var(--hz-muted,#58657b) }
.doc-summary { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 16px; margin: 0 0 24px; overflow-wrap: anywhere; }


body {
    background-color: #f5f7fc;
}
</style>

<style lang="less" scoped>
:deep(.arco-btn-size-medium:not(.arco-btn-only-icon) .arco-btn-icon) {
    font-size: 15px;

}

// banner图
.Heziyun-banners {
    background: url('@/static/img/document/banner.webp') no-repeat right;
    background-size: cover;
    position: relative;
    height: 25rem;

    .Heziyun-defaultWidth {
        position: relative;
        z-index: 2;
        height: 100%;


        .Heziyun-banner-title {

            span {
                color: #333;
            }

            p {
                color: #333;
            }

            .Heziyun-search {
                position: relative;

                svg {
                    position: absolute;
                    width: 30px;
                    height: 30px;
                    top: 50%;
                    left: 10px;
                    transform: translateY(-50%);
                }

                input {
                    width: 600px;
                    height: 50px;
                    border-radius: 2px;
                    outline: none;
                    padding-left: 40px;
                    padding-right: 100px;
                    background-image: linear-gradient(0deg, #fff, #f3f5f8);
                    border: 2px solid #fff;
                    box-shadow: 8px 8px 20px 0 rgba(55, 99, 170, .1);

                    &:focus {
                        background-image: linear-gradient(0deg, #fff, #fff);
                    }
                }

                button {
                    position: absolute;
                    right: 1px;
                    top: 50%;
                    transform: translateY(-50%);
                    width: 100px;
                    height: 95%;
                    background-color: #0056ff;
                    color: #fff;
                    cursor: pointer;
                    border-radius: 2px;
                    font-size: 16px;

                    &:hover {
                        background-color: #4c82ff;
                    }
                }
            }
        }
    }

}

// 文档列表
.Heziyun-file {
    .Heziyun-defaultWidth {
        padding: 3.5rem 0;

        .Heziyun-file-list {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 2rem;

            .Heziyun-item {
                color: #25345c;
                border: 1px solid #e1e6f4;

                .Heziyun-item-title {
                    font-size: 17px;
                    padding: 20px;
                    background: url('@/static/img/document/back2.webp') no-repeat center;
                    background-size: cover;
                    border-bottom: 1px solid #e1e6f4;
                }

                .Heziyun-grit {
                    display: grid;
                    grid-template-columns: repeat(2, 1fr);

                    a {
                        padding: 12px 15px;
                        display: flex;
                        align-items: center;
                        justify-content: space-between;
                        font-size: 15px;
                        color: #7786ab;
                        gap: 0.5rem;
                        min-width: 0; // 关键：允许flex子元素收缩
                        border: 1px solid transparent;

                        span {
                            display: block;
                            // 一处显示省略号
                            text-overflow: ellipsis;
                            overflow: hidden;
                            white-space: nowrap;
                            flex: 1; // 关键：占用可用空间
                            min-width: 0; // 关键：允许收缩到0
                        }

                        &:hover {
                            background-color: #fff;
                            box-shadow: 0 .5rem 1rem rgba(130, 158, 219, .16);
                            color: #0056ff;

                            svg {
                                opacity: 1;
                            }
                        }

                        svg {
                            width: 16px;
                            height: 16px;
                            opacity: 0;
                            flex-shrink: 0; // 防止图标被压缩
                        }
                    }

                    .matched {
                        border: 1px solid #0056ff;
                        animation: pulse 2s infinite;
                    }

                    @keyframes pulse {
                        0% {
                            box-shadow: 0 0 0 0 rgba(0, 86, 255, 0.4);
                        }

                        70% {
                            box-shadow: 0 0 0 10px rgba(0, 86, 255, 0);
                        }

                        100% {
                            box-shadow: 0 0 0 0 rgba(0, 86, 255, 0);
                        }
                    }
                }
            }


        }
    }
}

@media (max-width: 768px) {

    // banner图
    .Heziyun-banners {
        height: 80vw;

        .Heziyun-defaultWidth {

            .Heziyun-banner-title {
                align-items: center;

                .Heziyun-search {
                    position: relative;
                    width: 100%;

                    svg {
                        position: absolute;
                        width: 7vw;
                        height: 7vw;
                        top: 50%;
                        left: 10px;
                        transform: translateY(-50%);
                    }

                    input {
                        width: 100%;
                        height: 10vw;
                        padding-left: 10vw;
                        padding-right: 17vw;

                        &::placeholder {
                            font-size: 3.5vw;
                        }
                    }

                    button {
                        width: 17vw;
                        font-size: 4vw;
                    }
                }
            }
        }

    }

    // 文档列表
    .Heziyun-file {
        .Heziyun-defaultWidth {
            padding: 5vw;

            .Heziyun-file-list {
                grid-template-columns: repeat(1, 1fr);
                gap: 3vw;

                .Heziyun-item {

                    .Heziyun-item-title {
                        font-size: 5vw;
                        padding: 4vw 6vw;
                    }

                    .Heziyun-grit {
                        display: grid;
                        grid-template-columns: repeat(2, 1fr);

                        a {
                            padding: 3vw 4vw;
                            font-size: 4vw;

                            svg {
                                width: 3vw;
                                height: 3vw;
                            }
                        }
                    }
                }


            }
        }
    }
}
</style>
