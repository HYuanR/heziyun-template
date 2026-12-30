(function () {
  const page = window.clientOperateVue;
  if (!page || page.$el?.dataset.heziModule !== "mf_cloud") return;

  let pendingFlow;
  let flowOrderId;

  function supportsFlow() {
    const { status, suspend_type } = page.hostData;
    const suspendedForTraffic = status === "Suspended" && suspend_type === "overtraffic";
    return !page.initLoading &&
      (status === "Active" || status === "Grace" || suspendedForTraffic) &&
      String(page.cloudData.type || "").toLowerCase() !== "hyperv" &&
      page.cloudConfig?.manual_manage != null && Number(page.cloudConfig.manual_manage) === 0 &&
      page.cloudData.line?.bill_type === "flow";
  }

  function hasFlowQuota() {
    const { total_num, total } = page.flowData;
    if (total_num != null && total_num !== "") {
      return Number(total_num) > 0;
    }
    // Some upstream versions return only the formatted total.
    const quota = /^([\d,.]+)\s*GB$/i.exec(String(total || "").trim());
    return quota !== null && Number(quota[1].replace(/,/g, "")) > 0;
  }

  function formatUsage(value) {
    if (typeof value !== "number" && (typeof value !== "string" || !value.trim())) {
      return null;
    }
    const percent = Number(value);
    return Number.isFinite(percent) && percent >= 0 && percent <= 100 ? `${percent}%` : null;
  }

  const overview = Vue.observable({
    flowLoading: false,
    flowLoaded: false,
    hasFlowQuota,
    canShowFlow() {
      return supportsFlow() && (hasFlowQuota() || (!this.flowLoaded && Number(page.cloudData.flow) > 0));
    },
    canBuyFlow() {
      const dueTime = Number(page.hostData.due_time);
      const expiredSuspension = page.hostData.status === "Suspended" && dueTime > 0 && dueTime <= Date.now() / 1000;
      return supportsFlow() && hasFlowQuota() && !expiredSuspension && page.addonsArr.includes("FlowPacket");
    },
    canShowMetrics() {
      return !page.initLoading && page.hostData.status === "Active" &&
        String(page.cloudData.type || "").toLowerCase() !== "hyperv";
    },
    cpuUsage() {
      const metrics = page.cpu_realData || {};
      // CloudLogic supplies this set of defaults when upstream has no sample.
      if (Number(metrics.cpu_usage) === 0 && Number(metrics.memory_usage) === -1 &&
          metrics.memory_total === "-" && metrics.memory_usable === "-") {
        return null;
      }
      return formatUsage(metrics.cpu_usage);
    },
    memoryUsage() {
      return formatUsage(page.cpu_realData?.memory_usage);
    },
    startFlowPayment(orderId) {
      flowOrderId = orderId;
      page.handlerPay(orderId);
    },
    paymentSucceeded(orderId) {
      if (flowOrderId != null && String(flowOrderId) === String(orderId)) {
        flowOrderId = null;
        const request = loadFlow(true);
        if (page.activeName !== "4") {
          request.then(() => page.$refs.flowPacket?.getFlowPacketList());
        }
      }
      page.paySuccess(orderId);
    },
  });

  function loadFlow(afterPayment = false) {
    if (pendingFlow && !afterPayment) return pendingFlow;

    overview.flowLoading = true;
    const request = getFlow({ id: page.id })
      .then(({ data }) => {
        if (pendingFlow !== request) return;
        overview.flowLoaded = data.status === 200 && Boolean(data.data);
        if (overview.flowLoaded) page.flowData = data.data;
      })
      .catch(() => {
        if (pendingFlow === request) overview.flowLoaded = false;
      })
      .finally(() => {
        if (pendingFlow === request) {
          pendingFlow = null;
          overview.flowLoading = false;
        }
      });
    pendingFlow = request;
    return request;
  }

  page.$options.heziOverview = overview;
  page.doGetFlow = () => loadFlow();
  page.$watch(supportsFlow, (available) => {
    if (available) loadFlow();
  }, { immediate: true });
  page.$forceUpdate();
})();
