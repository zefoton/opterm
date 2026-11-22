<?php

namespace App\Http\Controllers;

use App\Models\SystemSetting;
use Illuminate\Http\Request;

class ContactController extends Controller
{
    public function show()
    {
        $siteName = SystemSetting::get('site_name', 'OpTerm Enterprise');
        $contactEmail = SystemSetting::get('contact_email', 'support@bezn.me');
        $contactPhone = SystemSetting::get('contact_phone', '+62 812-3456-7890');
        $complaintUrl = SystemSetting::get('complaint_url', 'https://forms.beznproject.com/complaint');
        $officeAddress = SystemSetting::get('office_address', 'Bezn Technologies Research Lab, Surabaya & Gresik, Jawa Timur, Indonesia');

        return view('contact', compact('siteName', 'contactEmail', 'contactPhone', 'complaintUrl', 'officeAddress'));
    }

    public function submit(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:100',
            'email' => 'required|email|max:100',
            'subject' => 'required|string|max:150',
            'category' => 'required|string|in:support,enterprise,security,general',
            'message' => 'required|string|min:10|max:5000',
        ]);

        // In production, dispatch notification mail or persist to ticket table
        return back()->with('success', 'Pesan Anda berhasil terkirim ke tim Bezn Technologies. Kami akan menindaklanjuti via email dalam kurun waktu 1x24 jam kerja.');
    }
}
