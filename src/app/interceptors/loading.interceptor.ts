import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

/** Header para pular o loading overlay em requisições específicas */
export const SKIP_LOADING_HEADER = 'X-Skip-Loading';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);

  // Pula se o header X-Skip-Loading estiver presente
  if (req.headers.has(SKIP_LOADING_HEADER)) {
    const cleanReq = req.clone({ headers: req.headers.delete(SKIP_LOADING_HEADER) });
    return next(cleanReq);
  }

  loading.show();
  return next(req).pipe(
    finalize(() => loading.hide())
  );
};
