// These rules produce review indicators. A match alone does not establish infection.
rule Roforge_Executable_Embedded_In_Image {
 strings:
  $png = { 89 50 4E 47 0D 0A 1A 0A }
  $jpg = { FF D8 FF }
  $pe = { 4D 5A }
  $elf = { 7F 45 4C 46 }
 condition:
  ($png at 0 or $jpg at 0) and ($pe in (8..filesize) or $elf in (8..filesize))
}

rule Roforge_Luau_Remote_Code_Execution {
 strings:
  $loader = "loadstring" ascii nocase
  $http1 = "HttpGet" ascii nocase
  $http2 = "GetAsync" ascii nocase
  $http3 = "RequestAsync" ascii nocase
 condition:
  $loader and any of ($http*)
}

rule Roforge_Luau_Encoded_Loader {
 strings:
  $loader = "loadstring" ascii nocase
  $chars = "string.char" ascii nocase
  $decode = "base64" ascii nocase
 condition:
  $loader and ($chars or $decode)
}

rule Roforge_Credential_Collection_With_Transport {
 strings:
  $secret1 = "Login Data" ascii nocase
  $secret2 = "AWS_SECRET_ACCESS_KEY" ascii nocase
  $secret3 = "BEGIN PRIVATE KEY" ascii nocase
  $send1 = "webhook" ascii nocase
  $send2 = "HttpPost" ascii nocase
  $send3 = "RequestAsync" ascii nocase
 condition:
  any of ($secret*) and any of ($send*)
}

// Behavioral matches require review and never establish infection by themselves.
rule Roforge_Luau_Obfuscated_Remote_Loader {
 strings:
  $exec = "loadstring" ascii nocase
  $remote1 = "HttpGet" ascii nocase
  $remote2 = "RequestAsync" ascii nocase
  $decode1 = "string.char" ascii nocase
  $decode2 = "bit32.bxor" ascii nocase
  $decode3 = "base64" ascii nocase
 condition:
  $exec and any of ($remote*) and any of ($decode*)
}

rule Roforge_Shell_Download_And_Persistence {
 strings:
  $download1 = "Invoke-WebRequest" ascii nocase
  $download2 = "DownloadString" ascii nocase
  $download3 = "curl " ascii nocase
  $persist1 = "CurrentVersion\\Run" ascii nocase
  $persist2 = "schtasks" ascii nocase
  $persist3 = "crontab" ascii nocase
  $execute1 = "Invoke-Expression" ascii nocase
  $execute2 = "IEX" ascii nocase fullword
  $execute3 = "| sh" ascii nocase
 condition:
  any of ($download*) and any of ($persist*) and any of ($execute*)
}

rule Roforge_Environment_Secrets_And_Exfiltration {
 strings:
  $collect1 = "process.env" ascii
  $collect2 = "os.environ" ascii
  $collect3 = "Login Data" ascii nocase
  $secret1 = "TOKEN" ascii nocase
  $secret2 = "PASSWORD" ascii nocase
  $secret3 = "CREDENTIAL" ascii nocase
  $send1 = "discord.com/api/webhooks/" ascii nocase
  $send2 = "api.telegram.org/bot" ascii nocase
 condition:
  any of ($collect*) and any of ($secret*) and any of ($send*)
}
