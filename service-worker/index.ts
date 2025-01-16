self.addEventListener('visibilitychange', function() {
  if (document.visibilityState === 'visible') {
      // console.log('APP resumed');
      window.location.reload();
  }
});

var refreshing: boolean;
self.addEventListener('controllerchange',
  function() {
    if (refreshing) return;
    refreshing = true;
    // console.log('controllerchange refreshed');
    window.location.reload();
  }
);