# OthelloWebAppOauth2ClientForPublic
AI機能搭載オセロで、Webアプリ（OAuth2.0 クライアント）のソースコード（公開版；セキュリティの都合で一部マスキング済み）。円安によるコスト増を踏まえて、AWS上でのサービスの公開は停止中。
<br>
このレポジトリは、「アーキテクチャの全体像」に登場するコンポーネントのうち、下部の「Webアプリ[OAuth2.0 クライアント]」部分に相当している。

## アーキテクチャの全体像
<img width="2030" height="1077" alt="全体像" src="https://github.com/user-attachments/assets/4ebc17a7-2089-4627-b5e9-497ead90d680" />

## Webブラウザをインターフェースとして、Webアプリを利用する際に使うコンポーネント（未ログイン時）
青色部分が利用するコンポーネント、灰色部分は利用しないコンポーネント
<img width="2030" height="1077" alt="Webアプリ（未ログイン時）" src="https://github.com/user-attachments/assets/3b3463ad-cee9-4349-bdc7-41ce68eec04e" />

## Webブラウザをインターフェースとして、Webアプリを利用する際に使うコンポーネント（ログイン時）
青色部分が利用するコンポーネント、灰色部分は利用しないコンポーネント
<img width="2030" height="1077" alt="Webアプリ（ログイン時）" src="https://github.com/user-attachments/assets/c6124d0d-0ff9-4b95-80df-6154e735d2f7" />

## Androidアプリをインターフェースとして、Webアプリ（AIオセロ機能を提供するWebAPI）を利用する際に使うコンポーネント（未ログイン時）
青色部分が利用するコンポーネント、灰色部分は利用しないコンポーネント
<img width="2030" height="1077" alt="Androidアプリ（未ログイン時）" src="https://github.com/user-attachments/assets/cd7a1b4b-d6e6-4f1a-8962-fdecce9864f8" />

## Androidアプリをインターフェースとして、Webアプリ（AIオセロ機能や対戦成績参照・更新機能を提供するWebAPI）を利用する際に使うコンポーネント（ログイン時）
青色部分が利用するコンポーネント、灰色部分は利用しないコンポーネント
<img width="2030" height="1077" alt="Androidアプリ（ログイン時）" src="https://github.com/user-attachments/assets/1729c6cd-baeb-4dc8-b01a-4d6410c18daa" />
