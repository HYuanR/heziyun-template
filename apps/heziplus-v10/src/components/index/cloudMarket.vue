<script setup>
import { safeSiteUrl } from '@/site-content/useSiteSection'
import { catalogHref } from '@/views/clientarea/routes.js'

const props = defineProps({
  settings: { type: Object, default: () => ({}) },
  footer: {
    type: Object,
    default: () => ({})
  },
  cloud_app: {
    type: Array,
    default: () => []
  }
})

const cloudApps = computed(() => {
  const position1 = []
  const notPosition1 = []

  for (const row of props.cloud_app) {
    const category = row.category && row.categoryParent
      ? catalogHref({ fpg_id: row.categoryParent, spg_id: row.category })
      : ''
    const actions = [
      { key: 'category', label: '购买', url: category },
      { key: 'tutorial', label: '教程', url: safeSiteUrl(row.tutorial) },
      { key: 'demo', label: '演示', url: safeSiteUrl(row.demo) },
    ].filter(x => x.url).sort((a,b) => Number(b.key === row.primary) - Number(a.key === row.primary))
    const item = { ...row, actions, url: actions[0]?.url || (Number(row.position) === 1 ? catalogHref() : '') }
    if (Number(item.position) === 1) {
      position1.push(item)
    } else {
      notPosition1.push(item)
    }
  }

  return {
    position1,
    notPosition1
  }
})
</script>

<template>
  <div class="Heziyun-cloudMarket Heziyun-padding">
    <div class="Heziyun-defaultWidth">
      <div class="Heziyun-commodity-title">
        <span v-intersect="{ class: 'bottom-top', delay: 0 }">
          {{ settings.title || $t('index.cloudMarket') }}
        </span>
        <p v-intersect="{ class: 'bottom-top', delay: 100 }">
          {{ settings.subtitle || $t('index.cloudMarket2') }}
        </p>
      </div>

      <div class="Heziyun-market">
        <div class="Heziyun-sketch" v-intersect="{ class: 'left-right', delay: 0 }">
          <div class="Heziyun-text">
            {{ footer.cloud_app_tips || '' }}
          </div>

          <div class="Heziyun-quartile">
            <div
              v-for="item in cloudApps.notPosition1"
              :key="item.id"
              class="Heziyun-item"
            >
              <img v-if="item.img" :src="item.img" alt="" loading="lazy">
              <div>
                <component :is="item.url ? 'a' : 'span'" :href="item.url || undefined">{{ item.name }}</component>
                <small v-if="item.purpose || item.environment">{{ [item.purpose, item.environment].filter(Boolean).join(' · ') }}</small>
                <a v-for="link in item.actions.slice(1)" :key="link.key" class="market-link" :href="link.url">{{ link.label }}</a>
              </div>
            </div>
          </div>
        </div>

        <div class="Heziyun-grid" v-intersect="{ class: 'right-left', delay: 0 }">
          <template v-for="item in cloudApps.position1" :key="item.id">
            <a v-if="item.actions.length < 2" class="Heziyun-itemN" :href="item.url">
              <img v-if="item.img" :src="item.img" alt="" loading="lazy">
              <p>{{ item.name }}</p>
              <small v-if="item.purpose || item.environment">{{ [item.purpose, item.environment].filter(Boolean).join(' · ') }}</small>
            </a>
            <div v-else class="Heziyun-itemN">
              <a class="application" :href="item.url">
                <img v-if="item.img" :src="item.img" alt="" loading="lazy">
                <p>{{ item.name }}</p>
                <small v-if="item.purpose || item.environment">{{ [item.purpose, item.environment].filter(Boolean).join(' · ') }}</small>
              </a>
              <div>
                <a v-for="link in item.actions.slice(1)" :key="link.key" class="market-link" :href="link.url">{{ link.label }}</a>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="less" scoped>
.Heziyun-cloudMarket {
  position: relative;
  overflow: hidden;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.2), rgba(0, 0, 0, 0.1));

  @keyframes rotates {
    to {
      transform: translate(-50%, -50%) rotate(360deg);
    }
  }

  @keyframes rotateReverse {
    to {
      transform: translate(-50%, -50%) rotate(-360deg);
    }
  }

  &::before,
  &::after {
    content: "";
    position: absolute;
    top: 50%;
    left: 50%;
    width: 200%;
    height: 200%;
    background: conic-gradient(
      from 0deg,
      rgba(255, 154, 162, 0.4),
      rgba(255, 183, 178, 0.58),
      rgba(255, 218, 193, 0.51),
      rgba(226, 240, 203, 0.57),
      rgba(255, 183, 178, 0.55)
    );
    transform: translate(-50%, -50%);
    animation: rotates 8s linear infinite;
    filter: blur(50px);
    opacity: 0.3;
    z-index: -1;
  }

  &::after {
    width: 180%;
    height: 180%;
    animation: rotateReverse 10s linear infinite;
  }

  .Heziyun-defaultWidth {
    margin: 0 15rem;

    .Heziyun-commodity-title {
      position: relative;
    }

    .Heziyun-market {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 5rem;

      .Heziyun-sketch {
        display: flex;
        flex-direction: column;
        gap: 2rem;
        width: 45%;

        .Heziyun-text {
          color: #666;
          line-height: 2;
          font-size: 0.85rem;
        }

        .Heziyun-quartile {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 1rem;
          color: #253554;
          font-size: 0.85rem;

          .Heziyun-item {
            display: flex;
            align-items: center;
            gap: 0.3rem;
            padding: 0.5rem;
            background-color: #ffffff4a;
            backdrop-filter: blur(10px);

            img {
              width: 1.2rem;
              height: 1.2rem;
              object-fit: contain;
            }
          }
        }
      }

      .Heziyun-grid {
        display: grid;
        grid-template-columns: repeat(3, auto);
        gap: 1.5rem;
        justify-items: end;

        .Heziyun-itemN {
          display: flex;
          align-items: center;
          flex-direction: column;
          gap: 1rem;
          width: 8rem;
          padding: 1.2rem 0;
          border: 2px solid #ffffff61;
          border-radius: 10px;
          background-image: linear-gradient(0deg, #ffffff36, #f3f5f8);
          box-shadow: 8px 8px 20px rgba(55, 99, 170, 0.1), -8px -8px 20px #ffffff7d;
          backdrop-filter: blur(10px);

          &:hover {
            background-color: #f3f5f8;
            box-shadow: inset 8px 8px 20px rgba(55, 99, 170, 0.11), inset -8px -8px 20px #fff;
          }

          img {
            width: 2.5rem;
            height: 2.5rem;
            object-fit: contain;
          }

          p {
            text-align: center;
            line-height: 1.6;
          }
        }
      }
    }
  }
}

@media (max-width: 768px) {
  .Heziyun-cloudMarket {
    .Heziyun-defaultWidth {
      margin: 0;
      font-family: "思源黑";

      .Heziyun-market {
        display: grid;
        grid-template-columns: 1fr;
        gap: 5vw;

        .Heziyun-sketch {
          width: 100%;
          gap: 3vw;

          .Heziyun-text {
            font-size: 3.5vw;
          }

          .Heziyun-quartile {
            gap: 4vw;
            font-size: 3.5vw;

            .Heziyun-item {
              gap: 1vw;
              padding: 2vw;

              img {
                width: 4vw;
                height: 4vw;
              }
            }
          }
        }

        .Heziyun-grid {
          width: 100%;
          gap: 3vw;
          grid-template-columns: repeat(2, 1fr);

          .Heziyun-itemN {
            width: 100%;
            gap: 3vw;
            padding: 2vw;
            font-size: 3.5vw;
            border-radius: 2vw;

            img {
              width: 8vw;
              height: 8vw;
            }
          }
        }
      }
    }
  }
}
.application { display: grid; gap: .7rem; width: 100%; justify-items: center; text-align: center; }
small { display: block; line-height: 1.5; color: #52617b; font-size: 13px; }
.market-link { padding: 5px; color: #145ddc; font-size: 14px; }
</style>
