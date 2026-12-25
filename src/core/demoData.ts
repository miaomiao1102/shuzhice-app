import type { ReviewReport } from '../types/report';

export function createDemoReport(): ReviewReport {
  return {
    name: '林知远',
    department: '商业增长产品部',
    role: '高级产品经理',
    year: '2026',
    headline: '从粗放拉新转向留存驱动，重构核心转化链路并实现单客贡献翻倍',
    achievements: [
      {
        id: 'ach-1',
        title: '重构核心转化漏斗，打通高价值线索闭环',
        challenge: '上半年线索转化率连续两个季度停滞在 6.2%，注册后 48 小时内流失率高达 64%，销售跟进缺乏分层依据。',
        breakthrough: '搭建“行为评分 + 场景化引导”双引擎，精简首屏表单字段从 9 项压缩至 3 项，并建立高意向客户 15 分钟自动路由机制。',
        outcome: '核心注册至付费转化率提升至 11.4%，季度新增有效签约额 1,480 万元，销售人效提升 36%。',
      },
      {
        id: 'ach-2',
        title: '搭建客户健康度预警体系，压降大客流失',
        challenge: '年框大客户续费主要依赖到期前人工回访，近 38% 流失在续费前 60 天已出现活跃度断崖下跌但无人察觉。',
        breakthrough: '联合数据与客户成功团队定义 5 项核心活跃衰减指标，上线自动化分级预警看板与标准化挽留 SOP。',
        outcome: '重点大客户年度净留存率（NDR）从 94% 攀升至 116%，全年成功挽回 19 家高危核心客户。',
      },
      {
        id: 'ach-3',
        title: '沉淀模块化方案中心，缩短交付周期',
        challenge: '跨行业方案定制高度依赖资深顾问手工拼装，平均交付耗时 14 天，成为旺季签单瓶颈。',
        breakthrough: '抽象高频行业场景为 12 套可配置标准模块，推出自助配置工作台并打通内部知识库模板同步。',
        outcome: '平均方案交付周期压缩至 4.5 天，团队季度并行承接项目数增长 2.1 倍。',
      },
    ],
    metrics: [
      {
        id: 'met-1',
        label: '付费转化率',
        value: '11.4',
        unit: '%',
        comparison: '同比 +5.2pp',
        baseline: '6.2',
      },
      {
        id: 'met-2',
        label: '大客净留存 NDR',
        value: '116',
        unit: '%',
        comparison: '同比 +22pp',
        baseline: '94',
      },
      {
        id: 'met-3',
        label: '新增签约总额',
        value: '1480',
        unit: '万',
        comparison: '超额完成 123%',
        baseline: '1200',
      },
      {
        id: 'met-4',
        label: '方案交付提速',
        value: '68',
        unit: '%',
        comparison: '14天降至4.5天',
        baseline: '25',
      },
    ],
    chartKind: 'column',
    chartTitle: '核心业务指标年度达成与基准对比',
    reflections: [
      {
        id: 'ref-1',
        issue: '早期需求验证周期偏长，个别中台功能投入两周开发后渗透率不足 12%。',
        action: '明年所有中型需求强制前置 3 天低保真灰度验证，以真实点击与留存门槛决定是否排期研发。',
      },
      {
        id: 'ref-2',
        issue: '跨部门协同过度依赖周会同步，关键里程碑风险暴露滞后 3–5 天。',
        action: '建立共享双周里程碑清单与红黄绿阻塞自动提醒机制，把沟通成本前置到立项阶段。',
      },
      {
        id: 'ref-3',
        issue: '个人精力较多消耗在紧急救火需求，对前沿行业标杆研究不够系统。',
        action: '固定每周五下午两小时为复盘与竞品深度拆解时段，每季度输出一份可落地的方法论文档。',
      },
    ],
    plans: [
      {
        id: 'plan-1',
        quarter: 'Q1',
        goal: '上线自助增购与阶梯定价引擎',
        target: '老客自助增购占比达 25%，增收 350 万',
      },
      {
        id: 'plan-2',
        quarter: 'Q2',
        goal: '完成 3 个重点垂直行业标准包沉淀',
        target: '标品交付率提升至 75%，平均耗时 <= 3 天',
      },
      {
        id: 'plan-3',
        quarter: 'Q3',
        goal: '升级客户健康度预测模型至 2.0',
        target: '高危流失识别提前至到期前 90 天，准确率 >= 82%',
      },
      {
        id: 'plan-4',
        quarter: 'Q4',
        goal: '沉淀年度增长方法论并完成团队梯队赋能',
        target: '年度 NDR 稳居 120%+，培养 2 名可独立负责子线的骨干',
      },
    ],
    customNotes: {},
    customTitles: {},
    isDemo: true,
  };
}

export function createEmptyReport(): ReviewReport {
  const currentYear = String(new Date().getFullYear());
  return {
    name: '',
    department: '',
    role: '',
    year: currentYear,
    headline: '',
    achievements: [
      {
        id: `ach-${Date.now()}`,
        title: '',
        challenge: '',
        breakthrough: '',
        outcome: '',
      },
    ],
    metrics: [
      {
        id: `met-${Date.now()}`,
        label: '',
        value: '',
        unit: '%',
        comparison: '',
        baseline: '',
      },
    ],
    chartKind: 'column',
    chartTitle: '核心指标达成对比',
    reflections: [
      {
        id: `ref-${Date.now()}`,
        issue: '',
        action: '',
      },
    ],
    plans: [
      {
        id: `plan-${Date.now()}`,
        quarter: 'Q1',
        goal: '',
        target: '',
      },
    ],
    customNotes: {},
    customTitles: {},
    isDemo: false,
  };
}
