<?php

namespace App\Http\Controllers;

use App\Services\DocsService;
use Illuminate\Http\Request;

class DocsController extends Controller
{
    public function index()
    {
        return redirect()->route('docs.show', ['slug' => 'overview']);
    }

    public function show(string $slug)
    {
        $categories = DocsService::getCategories();
        $pages = DocsService::getPages();
        $currentPage = DocsService::getPage($slug) ?? DocsService::getPage('overview');

        // Find previous and next pages
        $pageIndex = 0;
        foreach ($pages as $idx => $p) {
            if ($p['slug'] === $currentPage['slug']) {
                $pageIndex = $idx;
                break;
            }
        }

        $prevPage = $pageIndex > 0 ? $pages[$pageIndex - 1] : null;
        $nextPage = $pageIndex < count($pages) - 1 ? $pages[$pageIndex + 1] : null;

        return view('docs.show', compact('categories', 'pages', 'currentPage', 'prevPage', 'nextPage'));
    }
}
