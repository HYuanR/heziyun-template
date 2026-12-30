(function () {
  const page = window.clientOperateVue;
  if (!page || page.$el?.dataset.heziModule !== 'mf_dcim') return;

  let activeRequest;
  let flowOrderId;
  const overview = Vue.observable({
    flowStatus: 'idle',
    get canReadFlow() {
      const { status, suspend_type, billing_cycle } = page.hostData;
      const active = status === 'Active';
      const suspendedForTraffic = status === 'Suspended' && suspend_type === 'overtraffic';
      return (active || suspendedForTraffic)
        && billing_cycle !== 'on_demand'
        && page.cloudConfig.manual_resource === 0
        && page.cloudData.line?.bill_type === 'flow';
    },
    get hasQuota() {
      const total = page.flowData.total_num;
      if (total !== undefined && total !== null && total !== '') {
        return Number.isFinite(Number(total)) && Number(total) > 0;
      }
      // Older upstream responses contain the formatted quota only.
      const legacyQuota = String(page.flowData.total || '').match(/^\s*(\d+(?:\.\d+)?)\s*GB\s*$/i);
      return !!legacyQuota && Number(legacyQuota[1]) > 0;
    },
    get showFlow() {
      return this.canReadFlow && (this.hasQuota
        || (Number(page.cloudData.flow) > 0 && this.flowStatus !== 'ready'));
    },
    get canBuyFlow() {
      const dueTime = Number(page.hostData.due_time);
      const expired = page.hostData.status === 'Suspended' && dueTime > 0 && dueTime <= Date.now() / 1000;
      return this.canReadFlow && this.hasQuota && !expired && page.addonsArr.includes('FlowPacket');
    },
    startFlowPayment(orderId) {
      flowOrderId = String(orderId);
      page.handlerPay(orderId);
    },
    paymentSucceeded(orderId) {
      if (flowOrderId === String(orderId)) {
        flowOrderId = undefined;
        loadFlow(true);
      }
      page.paySuccess(orderId);
    },
  });

  function loadFlow(force = false) {
    if (activeRequest && !force) return activeRequest;

    overview.flowStatus = 'loading';
    const request = Promise.resolve()
      .then(() => getFlow({ id: page.id }))
      .catch(() => null)
      .then((response) => {
        if (activeRequest !== request) return;
        const result = response?.data;
        const data = result?.status === 200 && result.data;
        if (data) page.flowData = data;
        overview.flowStatus = data ? 'ready' : 'unavailable';
        activeRequest = undefined;
      });
    activeRequest = request;
    return request;
  }

  page.$options.heziOverview = overview;
  page.doGetFlow = loadFlow;
  page.$watch(() => overview.canReadFlow, (canReadFlow) => {
    if (canReadFlow) loadFlow();
  }, { immediate: true });
  page.$forceUpdate();
})();
