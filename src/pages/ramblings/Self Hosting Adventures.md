---
layout: ../../layouts/MarkdownLayout.astro
title: "Home Server Adventures"
description: "In which Pablo makes some ill informed decisions about his home server.""
---

I'm not sure how you will be viewing this page.

Originally, I wanted to self host it from a machine. I invested in a refurbished computer from ebay. The goal, over a standard hosting solution, was to have more control over my website.

[skip to tutorial](./Self%20Hosting%20Adventures)
# Part 1: Ebay computer
A few years before, I had a laptop which had since gone missing. I would have used it if I knew where it was. 

At the time, I genuinely believed setting up a home lab would be as simple as following a guide. I imagine it is this simple, for most people.

Over a week or two, with a lot of struggle, I got Forgejo running on a Proxmox instance, accessible via an ip address reserved on NoIp. My goal was to use the cluster for Forgejo, a personal page, and a development environment I could connect to when I was out of the house.

After this experience, I'm not sure I recommend Proxmox. Many modern technologies are optimized for Docker. While I'm sure you can use Docker with Proxmox, it's not the default. The two defaults available, containers and VMs, leave a lot to be desired for the amateur home server builder.

Both require a lot of tinkering in a terminal to get anything done. With VMs, for example, to even gain the ability to copy and paste into the remote terminal, you need to manually add a serial port deep in the machine's settings.

In my first attempt, I used VMs. I manually attempted to configure Forgejo from a blank Ubuntu Server VM. I strongly do not recommend this, either. Containers are generally less of a mess and more flexible.

The Forgejo service was exposed to the internet using Nginx. Configuring Nginx took a significant amount of the time.

Finally, I was chatting with Google Gemini to assist in the setup process. I also do not recommend this. The advice wasn't very helpful. I only resorted to this because I didn't find any guides for existing tools to support my precise use case, and I didn't understand the tools well enough to extend an existing guide. My main criticism of Proxmox is that the documentation was not good enough to help me in my situation, and generally does not provide a good entry point for new users to get themselves unstuck and diagnose issues.

I was so excited when everything (except the other two thirds of the server- the portfolio and the dev environment) was finally working. Then, one day later, the ebay server died.

I think it was a power supply failure? The power supply didn't have a BIST, so I tried to get in there with a multimeter, but the prongs were to fat to get into the PCIe holes. At that point, I gave up for a while.

Like clockwork, I found my old laptop the next day.

Then, on the same day I found *another* computer in a dumpster. Doesn't work.. but it's worth repairing. It's got an i5 and 8gb of ram.

Both desktops need replacement motherboards, power supplies, and probably cases since they're optiplex form factor and I'm more familiar working with ATX/mATX. I'm still waiting on replacement parts in the mail.

Well, I might as well try with the laptop right?
# Part 2: Laptop
New plan: use containers instead of VMs, hopefully don't get stuck on the Nginx configs again.

Of course, I immediately forgot my root password, and had to reinstall Proxmox. The USB drive which I used to install it to the laptop in the first place had gotten corrupted(?) during the installation process, and Rufus wouldn't touch it until it had done a "dual-pass sector validation", which took 4 hours. After years of using Rufus for all manner of things, this had never happened before, so it was pretty demotivating. Eventually, the operating system was installed.

Proxmox only recognizes devices which are present during installation. If you plug a USB drive in after Proxmox is installed, it will not automatically pick up on the device.

I thought the reason the machine wasn't recognizing the ethernet cable I plugged in was because the old laptop had a broken port. This could have been confirmed incorrect with dmesg.

I ordered an adapter online, waited half a week for it to arrive, and of course, plugging in the USB Ethernet adapter did nothing. 

It is possible to manually add new USB devices through the terminal, in a way that is permanent. But this process is involved, particularly in the case of network adapters, since you have to recognize the device and configure it as a network adapter, then solidify these changes via a slew of edits to your system configuration files.

Eventually, I learned about the rule about USB devices needing to be present during installation, and determined it would be easier to reinstall Proxmox from scratch, with the adapter plugged in, making for the third reinstall on this device.

It turns out there's actually a "community script" database for Proxmox users, and even a script to automatically spin up a working forgejo container, skipping a lot of the working of setting up the service manually on a VM. Great! Now to get it connected to the internet.

Adding Nginx was, somehow, more difficult than last time. Nginx didn't work on the container for a distinct, equally esoteric reason to the reason it didn't work on the VM. Some installations of Nginx are so.. screwy.. that they don't reference their own config files correctly, and you have to change weirder, deeper config files to point config files to other config files. That took a good while to figure out.

Currently, we're back where we started with the first machine. A Forgejo server hosted with https using Nginx. The certification is done using Lets Encrypt. Let's see if I can turn this project into something valuable.
# Part 3. Tutorial - How to turn your laptop into a (not) scalable forge server.
[Forgejo](https://forgejo.org/) is an alternative to GitHub which can be self-hosted. The appeal is that you can place your code on computers which you own instead of Microsoft. It's still good to have mirrors on GitHub for the sake of backing up your data, but working within a Forgejo server can give you access to premium features you might not otherwise have on GitHub, including workers, pages, and wikis on private repos. Whether you're making a basement startup or just want another place to keep your code, it's a good option.

This guide covers installing forgejo, and exposing it to the public internet. If you just want forgejo on your home network, Steps 1-3 are enough for you.

Restrictions:
 - $0. This guide will cost no money to follow.
 - Intermediate level. I will only assume basic familiarity with unix terminal. No networking background required.
 - Explanations. I will do my best to explain why each step is happening.

Goals:
 - Learn the basics of Proxmox
 - Learn the basics of home server deployment

This setup is relatively frictionless zero to public hosting. It is, however, jank as hell. I would recommend following as an exercise. Steps 1 through 3 are particularly good. Then, do your own research into domains and exposing things to the public web to find the right solution for you.

**Step 1: Installation**
Download [Proxmox VE](https://www.proxmox.com/en/downloads/proxmox-virtual-environment/iso) and install it to a USB drive using [Rufus](https://rufus.ie/en/#download). This turns the USB drive into "bootable media," which a computer can use to power on instead of its regular operating system. That stick will later overwrite whatever is on the computer, so back up important stuff.

Then, grab your old laptop, make sure it is fully off, plug the USB in, and turn it on. While turning the laptop on, repeatedly click either Esc (Asus), Esc (HP, when the "startup menu" appears, press F9), F1 (ThinkPad), F2 (Ideapad), F12 or Fn+F12 (Dell, Lenovo - not thinkpad or ideapad, Acer) depending on the make of the laptop. This should open the "boot menu."

 > Specs: This setup requires a 2 core CPU, ~4 gb of RAM and a minimum 8gb of storage + whatever you intend to use on the forge server.

Your laptop may have the boot menu disabled. This is controlled in the BIOS menu. F2 (Dell), F10 (HP), F2 (Acer), F2 or Del (ASUS). Lenovos vary more in this category. If you don't see the boot menu / BIOS menu key here or it doesn't work for your computer, you can usually find it by looking up the make and model of your laptop online.

Once you get to the boot menu, select the USB device as the boot device. At this point, make sure that any peripherals- ethernet cables, usb devices, etc. that you intend to use with this server are connected to the server. Proxmox will not work with wifi by default. I've looked for good guides on Proxmox over wifi and found none, and not found success doing it myself. The developers also recommend against it. So, if you haven't yet, grab an ethernet cable and plug it in. I think this is dumb, too. But if you are imagining some awesome scheme to get the wifi set up, it would at least be nice to have ethernet first to install packages and stuff. Hit Enter, select "Terminal installation" (I find the graphical installation to be more screwy), and follow the instructions. 

After all instructions are followed, and all loading bars are finished, you will be prompted to set up a root user and password, which you would be good to remember. Other devices connected to your home network will now be able to access the server. The laptop should also now appear as a black terminal. You can log in to the terminal with the details you specified and start typing commands like a regular linux computer, though some regular comforts of Ubuntu have been removed from Proxmox for the sake of keeping the installation lightweight. Most things can be reinstalled with `apt` if you feel they are missing.

**Step 2. Initial Set Up**
To get the server's address within your home network, go to the server and type `ip a` to list network adapters and their addresses. One should appear in the form `192.168.x.y` or similar. To get the server's deployed services, type `ss -tulpn`, this will show a list of patterns of connections and ports the server will accept.

Say you have found an ip address `a.b.c.d`, and `ss` has revealed the port `8006`. 8006 is the port where Proxmox exposes its dashboard, which is where the majority of the work happens to manage the server.

On another device on the same network, open a browser and connect to `https://a.b.c.d:8006/`, replacing `a.b.c.d` with the matching address from `ip a`. This should connect you to the dashboard.

Things that can go wrong here:
 - We haven't set up the laptop to stay powered on fully while it is closed yet. If you closed your laptop, it won't accept the incoming connection because it can't process it.
 - If the connecting device is not on the same network as the server, this ip address probably doesn't exist.
 - I, personally, lost at least an hour of my life, cumulatively, to mixing up fields of the ip address, like typing 168.192 instead of 192.168. Double check, please. For me :)

If all goes well, the browser will give a security warning, you will dutifully ignore it, and be moved on to the Proxmox VE Dashboard and prompted to log in again.

The security warning has to do with certificates. Browsers determine whether your connection is "secure" basically by asking a point of authority, a Certificate Authority or CA, "is this website secure, papa?" Then the CA gives a silent thumbs up or thumbs down. Your installation of Proxmox VE only exists on your home network, so it's impossible for CAs to even know about it, much less give it the all clear. Being "secure", they default to panicking and assuming your credit card is being stolen.

From the Dashboard, we can select the main "node", which represents the laptop, from the tree on the left. Then, the center panel will have a list of options. Click "Shell" to open a shell. You are now controlling the server remotely. As we spin up containers, we will also be using this feature to open shells remotely on the containers.

**Step 3. First Container**
I would argue that Proxmox VE's main asset it a database of [community scripts](https://community-scripts.org/) for powering up your server. We're going to use the [forgejo script](https://community-scripts.org/scripts/forgejo#install). Let's take a quick look inside to see what it does.

It comes in two variants:

`var_os='debian' bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/forgejo.sh)"`

and

``var_os='alpine' bash -c "$(curl -fsSL https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/forgejo.sh)"``

I used alpine, but I recommend debian because it uses the more popular `systemd` system for managing `forgejo`, and later `nginx`, instead of `rc` like alpine.

All the website wants us to do is copy one of these commands into our rooted Proxmox terminal. What could go wrong? Seriously, I love that IT people are so dedicated to security, and then their *primary* advice for doing anything hard is to blindly pipe in an untrusted shell script from the internet into their root session. This one's fine, though.

The first part of the command sets an environment variable: `var_os`. The script we pull from the internet will use this variable to make decisions. There are other options on the page to set more variables, if you like. This particular script is actually fairly well developed.

The second part stuffs the terminal's face with whatever comes out of `https://raw.githubusercontent.com/community-scripts/ProxmoxVE/main/ct/forgejo.sh`

This is what comes out:

```sh
#!/usr/bin/env bash
_cs_boot="${COMMUNITY_SCRIPTS_CORE_DIR:-$(dirname "${BASH_SOURCE[0]}")/../../core}/core/build.func"
source "$_cs_boot" 2>/dev/null || source <(curl -fsSL "${COMMUNITY_SCRIPTS_CORE_URL:-https://raw.githubusercontent.com/community-scripts/core/main}/core/build.func")
# Copyright (c) 2021-2026 tteck
# Author: tteck (tteckster)
# License: MIT | https://github.com/community-scripts/ProxmoxVE/raw/main/LICENSE
# Source: https://forgejo.org/

APP="Forgejo"
var_tags="${var_tags:-git}"
var_arm64="${var_arm64:-yes}"
var_unprivileged="${var_unprivileged:-1}"
if [[ -z "${var_os:-}" ]] && command -v pveversion >/dev/null 2>&1; then
  var_os=$(msg_menu "Choose the container OS" \
    "debian" "Debian 13" \
    "alpine" "Alpine (smaller footprint)")
fi

if [[ "${var_os:-}" == "alpine" ]]; then
  var_cpu="${var_cpu:-1}"
  var_ram="${var_ram:-256}"
  var_disk="${var_disk:-1}"
  var_version="${var_version:-3.24}"
else
  var_cpu="${var_cpu:-2}"
  var_ram="${var_ram:-2048}"
  var_disk="${var_disk:-10}"
  var_version="${var_version:-13}"
fi

header_info "$APP"
variables
color
catch_errors

update_deb_based() {
  if [[ ! -d /opt/forgejo ]]; then
    msg_error "No ${APP} Installation Found!"
    exit
  fi
  if check_for_codeberg_release "forgejo" "forgejo/forgejo"; then
    msg_info "Stopping Service"
    systemctl stop forgejo
    msg_ok "Stopped Service"

    fetch_and_deploy_codeberg_release "forgejo" "forgejo/forgejo" "singlefile" "latest" "/opt/forgejo" "forgejo-*-linux-$(arch_resolve)"
    ln -sf /opt/forgejo/forgejo /usr/local/bin/forgejo

    if grep -q "GITEA_WORK_DIR" /etc/systemd/system/forgejo.service; then
      msg_info "Updating Service File"
      sed -i "s/GITEA_WORK_DIR/FORGEJO_WORK_DIR/g" /etc/systemd/system/forgejo.service
      systemctl daemon-reload
      msg_ok "Updated Service File"
    fi

    msg_info "Starting Service"
    systemctl start forgejo
    msg_ok "Started Service"
    msg_ok "Updated successfully!"
  else
    msg_ok "No update required. ${APP} is already at the latest version."
  fi
}

update_alpine() {
  msg_info "Updating Alpine Packages"
  $STD apk -U upgrade
  msg_ok "Updated Alpine Packages"

  msg_info "Updating Forgejo"
  $STD apk upgrade forgejo
  msg_ok "Updated Forgejo"

  msg_info "Restarting Forgejo"
  $STD rc-service forgejo restart
  msg_ok "Restarted Forgejo"
  msg_ok "Updated successfully!"
}

function update_script() {
  header_info
  check_container_storage
  check_container_resources
  run_os_update
}

start
build_container
description

msg_ok "Completed successfully!\n"
echo -e "${CREATING}${GN}${APP} setup has been successfully initialized!${CL}"
echo -e "${INFO}${YW}Access it using the following URL:${CL}"
echo -e "${GATEWAY}${BGN}http://${IP}:3000${CL}"
```

I'm not good enough at bash to break this down line by line, but it basically defines the container. The dashboard we set up earlier gives you a nice GUI to make containers, VMs, resource pools, users, etc. But all those actions can just as well be performed from the server shell. That is the exact approach of this script. So, you will copy the whole command from earlier into your remote shell from Step 2, and hit Enter. Again, this pulls the script from the internet, and runs it with the `var_os` that you specify.

```zsh
    ______                        _     
   / ____/___  _________ ____    (_)___ 
  / /_  / __ \/ ___/ __ `/ _ \  / / __ \
 / __/ / /_/ / /  / /_/ /  __/ / / /_/ /
/_/    \____/_/   \__, /\___/_/ /\____/ 
                 /____/    /___/        
  ⚙️  Using Default Settings on node pve
  💡  PVE Version 9.2.2 (Kernel: 7.0.2-6-pve)
  🆔  Container ID: 101
  🖥️  Operating System: debian (13)
  📦  Container Type: Unprivileged
  💾  Disk Size: 10 GB
  🧠  CPU Cores: 2
  🛠️  RAM Size: 2048 MiB
  🚀  Creating a Forgejo LXC using the above default settings
  
  ✔️  Storage 'local-lvm' (lvmthin) validated - Free: 142.6GB  Used: 336.6MB
  ✔️  Template storage 'local' validated - Free: 60.7GB  Used: 4.2GB
  ✔️  Template search completed
  ✔️  Template debian-13-standard_13.6-1_amd64.tar.zst [online]
  ✔️  Template download successful.
  ✔️  Container 101 created
  ✔️  Container started
  ✔️  Network reachable (----)
  ✔️  Container customized
  ✔️  Set up Container OS
  ✔️  Network Connected: ----
  ✔️  IPv4 Internet Connected
  ✔️  IPv6 Internet Connected
  ✔️  Git DNS: github.com:(✔️ ) raw.githubusercontent.com:(✔️ ) api.github.com:(✔️ )
  ✔️  Updated Container OS
  ✔️  Installed Dependencies
  ✔️  Deployed: forgejo (17.0.2)
  ✔️  Setup Forgejo
  ✔️  Created Service
  ✔️  Customized Container
  ✔️  Cleaned
  ✔️  Completed successfully!

  🚀  Forgejo setup has been successfully initialized!
  💡  Access it using the following URL:
  🌐  http://----:3000
```

When the process completes, you will be able to connect to your forge server on your home network. The first time someone connects to a forge server, they are prompted to go through initial set up, where they can set up an administrator username and password. Do this. Setting an admin username and password will give you a login for the forgejo container when we access the shell in the next step.

> This is a good chance to actually **use** forgejo for a bit before moving forward. If you don't like it just on your home network, chances are, you won't like it much over the internet, either. There's plenty to explore and try out on the community scripts page. So make sure not to have tunnel vision about this like I did.

[here](https://stackoverflow.com/questions/45967872/how-to-setup-local-domain-in-local-network-that-everyone-can-see) is a good guide on setting up local DNS *without* exposing things outside of your home network, if that's what you want. This means you will be using catchy names to connect to your services instead of random ip addresses, even though you won't be able to connect to them from outside the house. That guide works better if you have the Ubuntu version of the forge container installed.
 
**Step 4. Connecting your computer to the internet**
Ok. So. You have a computer. You may even want to connect it to the internet. I achieved this using [NoIp](https://www.noip.com/), a free service for domain names. Make an account and claim a domain name.

There are alternatives for free IP addresses if you go digging. Though generally I haven't found any services offering what are called AAAA records, which allow for one person to register a domain like `*.myawesomesite.game` where `*` can be replaced with anything. This is called "wildcard" and is an industry standard for isolating services. We can achieve AAAA records for free, and will explore this later, but it comes with a pretty heavy tradeoff.

The first step is to go to your home router settings (usually available at [192.168.1.1](https://192.168.1.1), with login details on the back of your router). We need two settings here. Dynamic DNS (DDNS) and Port Forwarding. In the Dynamic DNS menu, enter the domain name you claimed earlier. 

Now, in port forwarding, add a rule to forward port 3000 to port 3000 on the container. You can find the ip address of the container manually by selecting the container in the Proxmox VE dashboard, opening the Shell, logging in with the admin credentials set in part 3, then typing `ip a`, or, if your router recognizes the container, you may be able to select it from the settings page in a drop-down menu. 

Why did that happen? Why are we doing this?

Ports are "channels" for internet traffic. While you might have the address of a computer, not knowing the right port to communicate on might make your communications effectively useless. Traditionally, ports 80 are for HTTP and 443 are for HTTPS. When you visit a website on the internet, like [youtube.com](https://youtube.com), your browser extends this to "https://www.youtube.com". Then, a Domain-name resolution server (DNS) resolves www.youtube.com to an IP address.

In your Proxmox VE shell, you can test this by running `nslookup www.youtube.com`. (`nslookup` might be a tool you have to install by first running `apt install bind9-dnsutils`).

```zsh
root@pve:~# nslookup www.youtube.com
Server:         192.168.1.1
Address:        192.168.1.1#53

Non-authoritative answer:
Name:   www.youtube.com
Address: 142.251.156.4
Name:   www.youtube.com
Address: 142.251.150.4
Name:   www.youtube.com
Address: 142.251.157.4
Name:   www.youtube.com
Address: 142.251.154.4
Name:   www.youtube.com
Address: 142.251.153.4
Name:   www.youtube.com
Address: 142.251.152.4
Name:   www.youtube.com
Address: 142.251.155.4
Name:   www.youtube.com
Address: 142.251.151.4
Name:   www.youtube.com
Address: 2001:4860:482c:400::
Name:   www.youtube.com
Address: 2001:4860:4826:400::
Name:   www.youtube.com
Address: 2001:4860:4829:400::
Name:   www.youtube.com
Address: 2001:4860:482b:400::
Name:   www.youtube.com
Address: 2001:4860:482a:400::
Name:   www.youtube.com
Address: 2001:4860:4827:400::
Name:   www.youtube.com
Address: 2001:4860:482d:400::
Name:   www.youtube.com
Address: 2001:4860:4828:400::

```

If you set up your custom domain on your router with Dynamic DNS, the following should also work:

```zsh
root@pve:~# nslookup <your domain>
Server:         192.168.1.1
Address:        192.168.1.1#53

Non-authoritative answer:
Name:   <your domain>
Address: <your ip>
```

IP addresses change. Your internet service provider changes them! Dynamic DNS ensures that even if the "Address" field changes, the domain will still map to it. 

When you connect to youtube, or myawesomesite.game, or any domain name, you first connect to it over port 80. Then, depending on how the server responds, a "TLS handshake" may happen. This is a protocol where your lame, stupid, unsecured HTTP connection is upgraded to an HTTPS connection. The S stands for secure, in case you couldn't tell.

The HTTP server on port 80 returns a message: "301". When the client receives "301", they understand a TLS handshake is about to happen, and begin instead sending traffic to port 443. Some nonsense about certificates happens, the CAs are called, and eventually all traffic is being sent over port 443 and you are safe to send your login and banking information to the webpage without worrying about hackers stealing your information.

Currently, we only added a port forwarding rule for port 3000, which doesn't have any special meaning. We can verify the port forwarding works by running

```zsh
root@pve:~# curl -Iv <your domain>:3000
```

If you didn't put ":3000", the `curl` command would try to pull from port 80. The result should be something like "200." Congratulations, you have connected your forge to the internet over HTTP.

**Step 5-A. Connecting your computer to the internet**
 > This section requires editing text. For this particular context, I recommend the "nano" editor.

But, wait, that's not HTTP-S. We want S, right? for the security?

Honestly, at this point, I think my expertise breaks down. I do know how to write the basic nginx configs to make this work. I can give you a basic rundown of how to do it. But I don't know if I recommend following through with this. If you want security, it may be easier to skip to Step 6 to learn about the other approach. 

This approach is also what breaks [mynetworksettings.com](https://mynetworksettings.com), because we're going to have to forward ports 80 and 443 to the forge container. Doing that "steals" traffic from mynetworksettings and makes the router settings only accessible from 192.168.1.1, which feels wrong. 

Additionally, only after setting this up did I learn about [Nginx Proxy Manager](https://github.com/NginxProxyManager/nginx-proxy-manager) (and the associated [Proxmox VE Community Script](https://community-scripts.org/scripts/nginxproxymanager?from=scripts&fromQ=domain)), which I assume makes all of this a whole lot easier.

The first step is to install nginx on the forge container. Open the Shell of the forge container and run:

`apt install nginx certbot python3-certbot-nginx` 

Certbot is a program that's going to allow us to connect to the Let's Encrypt CA, a fully automated CA (kind of defeats the point, right?). Anyway, the commands to install nginx, certbot, and the certbot plugin for validating nginx services are slightly different on the alpine install. You're on your own if you decided to go down that route, but I have verified that it works.

Nginx is a program that's going to turn our forgejo HTTP server on port 3000 into an HTTPS web server on ports 80 and 443.

Now, if not created, create a folder `/etc/nginx/sites-available`
`mkdir /etc/nginx/sites-available`

I have two entries in sites available.

```zsh
forgejo:~# ls /etc/nginx/sites-available/*
/etc/nginx/sites-available/forgejo      /etc/nginx/sites-available/forgejo-ssl
```

The first one, `forgejo`, is a config for a basic http server. It's only job is to route traffic coming from port 80 to port 3000.

```nginx
http { server {
    listen 80;
    server_name <your domain>;

    client_max_body_size 512M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Connection $http_connection;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
} }
```

The second one, `forgejo-ssl` is a config for an https server, returning a 301 on http connections and providing the Let's Encrypt certificates which we will be generating in a moment.

```nginx
server {
    listen 443 ssl;
    http2 on;
    listen [::]:443 ssl;
    server_name <your domain>;

    ssl_certificate /etc/letsencrypt/live/<your domain>/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/<your domain>/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    client_max_body_size 512M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Connection $http_connection;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name <your domain>;

    return 301 https://$host$request_uri;
}
```

Make sure to replace `<your domain>` with your actual domain before using either config!

Once you have your configs loaded up, run

`ln -sf /etc/nginx/sites-available/forgejo /etc/nginx/sites-enabled/` to enable to site, then run `nginx -t` to test the current configuration.

One trap you can fall into here is that nginx reports no errors, but the site still doesn't work. This can happen if nginx isn't *using* the configuration you just provided it. One way to double check is to look in `/etc/nginx/nginx.conf`

```
...
        include /etc/nginx/sites-enabled/*;
        include /etc/nginx/sites-enabled/*.*;
...
```

I had to add these lines to the "http" block to make nginx recognize the sites-enabled configs in the first place, which was pretty jank. Again, I hope users of Nginx Proxy Manager don't face this kind of trouble.

Once Nginx is all linked and all its tests pass, run `systemctl restart nginx`.

The result should be:
 - Configs for both http and https in sites-available
 - Linked config for http in sites-enabled
 - Nginx running and using the config in sites-enabled

Now, time to finish the port forwarding rules, if they weren't done already, and get a certificate from Let's Encrypt.

Go to your router's settings, and forward ports 80 and 443 to ports 80 and 443 of the forge container. This will break mynetworksettings.com! So if you weren't before, start using 192.168.1.1 to connect to the router dashboard.

At this point, you should be able to connect to your forgejo server over HTTP from the public internet, using your custom domain. Good Job!

Now, in the forge container shell, run `certbot certonly --dry-run --debug-challenges -v --nginx -d <your domain>`.

This tells the Let's Encrypt service to try to access your website and give it a certificate. But only to test! All the extra flags basically say to dump as much debug information into the terminal as possible, so you have a lot of evidence to go off of if something goes wrong.

Once this test reports "success", you can run it for real by removing the certonly and --dry-run arguments. If successful, this will write the certificates to the locations referenced by the `forgejo-ssl` config earlier. 

Now, delete `/etc/nginx/sites-enabled/forgejo`, and run `ln -sf /etc/nginx/sites-available/forgejo-ssl /etc/nginx/sites-enabled/` to enable to ssl version of the site.

Finally, you should be able to connect to your forgejo server over HTTPS from the public internet, using your custom domain.

Let's Encrypt certificates don't last forever. You can set up a chronjob to renew them automatically, or manually renew them when they go out. To renew your certificate, run `certbot renew --dry-run -v --nginx --cert-name <your domain>`. Then, if that succeeds, run the same command with the `--dry-run` flag removed to renew the certificate.

**Step 5-B. Connecting. Your computer. To the Internet.**
There is a way to get AAAA domains for free. A path which the jedi will not tell you about. This approach is a complete substitute for Step 5-A, so you don't need anything from that step here. If you're halfway through step 5, I recommend grabbing a fresh forgejo container by rerunning the community forgejo script.

[Tailscale](https://tailscale.com/) is a VPN service which completely isolates the devices you attach to it from the public internet. See, instead of connecting our forge server to the public internet, it is, in fact, easier, to make an entirely separate private internet for the sole purpose of containing the forge server. This will allow authorized devices: your phone, laptop, apple watch?? to connect to the forge server from outside of your home network. 

Tailscale can be downloaded as a mobile app, desktop application, or terminal utility. In all 3 contexts, it does the same thing. It associates the device with a Tailscale account, isolating that device to the private network. While Tailscale is enabled on your phone or tablet, that device WILL NOT BE ABLE TO ACCESS the public internet at the same time, which is rather clunky.

The reason this solution didn't work for me in the long run is because I already use NextDNS for blocking and trackers some custom domains on my phone and laptop. Tailscale is incompatible with NextDNS. In my experience, trying to run both at the same time either disables one or the other automatically or doesn't let you connect to anything.

I also.. just.. felt like criminal, having Tailscale installed on my phone. It reminds me of when I was trying Brave browser and I kept having to tell myself I'm not there for the Web3 integration.

The good side of this is that, since the private network is private, there is no reason not to allow a usually expensive feature like wildcard AAAA domains for free users. And indeed, you can do this. By default, in Tailscale, each device on the system gets its own subdomain. laptop.tailscale.com, phone.tailscale.com, forge.tailscale.com etc. Perfect. 

The setup is also fairly easy. Just make an account on tailscale.com, then follow the [official download instructions for linux](https://tailscale.com/download/linux) inside the forge Shell.

Once you have tailscale set up on the container, your phone, and all the device you want to have access to the forgejo container, it should all just work. Go to `forge.tailscale.com:3000`, or whatever url the machine got assigned in tailscale, to connect over HTTP. Since the network is completely private, HTTP is perfectly "secure" here, there's no need for nginx/certbot shenanigans.

**Part 6. Connecting *to* your computer *from* the internet!**
Time for a victory lap!

Whether you went with approach 5-A or 5-B, the following checks should pass from a device *not* on your home network. If you stopped at Step 3, the following should pass from any device on your home network. Replace `<your domain>` below with your domain, like `www.myawesomesite.game` for step 5-A, or  `www.myawesomesite.game:3000` for approaches 3 or 5-B.

 - `nslookup <your domain>` should return the ip address of the forge server
 - `curl -Iv <your domain>` should return "301" for approach 5-A, "200" otherwise.
 - `curl -LIv <your domain>` for approach 5-A should trace the entire TLS handshake, printing 301, then showing the certificate public key, then showing the transfer from port 80 to port 443.
 - `nmap <your domain> -p 80|443|3000` should show the result of pinging ports 80, 443 in the case of approach 5-A, or the result of pinging port 3000 in case of approaches 5-B and 3.

And of course, opening your browser and connecting to `<your domain>` should open the forgejo web interface, fully functional and configured. Remember your admin credentials! And don't forget to add your friends to the server so you can get to forging some cool software together.
# Part 4. Conclusion
I hope this guide helps someone. But if I had to add something, absolutely don't
forward ports!

I got DDOS'd immediately. My cybersec professor would be dissappointed in me. Sorry, Chapman. I
remember researching for this project and seeing advice on forums not to do this,
and promptly igoring it. 

That does point to an issue with my hubris here. I took cybersecurity in college.
It seems to have given me the delusion that I knew what a server was. My professor
was a big advocate for adding a course on networking to the core curriculum for
computer science. There was a window of time where I could have taken this
networking course, and I didn't.

A lot of the basic tools that slowed me down a lot in this process were tools I
would have learned in and out if I took that class. No stopping to look up what
`curl -I` does or `curl -L`.

Finally, the hardware side of this project continues to stress me out. As I mentioned earlier, my plan was to gather some compute I had acquired on the cheap and add it to the cluster. I still
have a lot of (not working) computers lying around, taking up space. Sometimes,
more parts come in from Ebay. I tinker with them, realize I made some, somehow
new error in how I ordered them, and return or resell them each time. I do not have
the strength of knowledge nor the strength of character to weild these magic
items. That's why I recommend reusing an old computer. As long as it turns on,
you really are saving yourself a lot of time. And if you do delve into the depths
of the Optiplexes and the Elitedesks of the world, just know there are much
scarier things on this earth than ATX form factor and BIST power supplies.

Some good guidelines for IT that I learned in this process, since this was my first big home IT project:
 - Don't edit config files if you can avoid it. It's a deep rabbit hole and usually not very rewarding.
 - Spend as much time as possible researching how to do things relative to actually doing things. Many people spend a lot of time making things easy, then not a lot of time putting their solutions out there and making them accessible. The Proxmox community scripts for example. That page isn't linked anywhere on the dashboard, despite it clearly being an integral part of how users are supposed to interact with the tool.
 - There's definitely a portion of people in IT that *like* things being complicated. Whether it's for security, or security, or security, all of the strange complexity that I faced here arose from decisions made by people. That highlights the value of finding tools which not only are simple, but have developer communities which value simplicity. When you decide to make something stupidly complicated, you are taking life force away from potentially millions of people. It is harmful. To me. Some things are complicated for a reason, but I get the sense that a lot of steps here could have been slimmed down. Conciseness is King, not power.

I'm used to everything in my life being a complete failure. So, all things
considered, this project went relatively well. I didn't lose money, the
DDOSing went away after I restarted my router a few times, and I know how to set
up a home server on a VPN like Tailscale in a pinch. While that isn't quite what
I imagined- a real, publicly accessible server -it's economical and functional.