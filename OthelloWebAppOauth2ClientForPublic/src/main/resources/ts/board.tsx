import React from 'react';
import { createRoot } from 'react-dom/client';

const BOARD_SIZE = 8;
const BOARD_SIZE_PLUS_SENTINEL = BOARD_SIZE + 2;
const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;
const MAX_CONSECUTIVE_AI_TURNS = CELL_COUNT - 4;
const STONE = {
  SENTINEL: -1,
  EMPTY: 0,
  BLACK: 1,
  WHITE: 2,
} as const;
const PLAYER = {
  BLACK: 1,
  WHITE: 2,
} as const;
const AI_PLAYER = PLAYER.BLACK;
const LEAD = {
  BLACK: 'black',
  WHITE: 'white',
  DRAW: 'draw',
} as const;
const OTHELLO_MODE = {
  NORMAL: 'normal',
  MICAN: 'mican',
  AI: 'ai',
} as const;
const OTHELLO_MODES: readonly OthelloMode[] = Object.values(OTHELLO_MODE);
const GAME_TYPE = {
  ANONYMOUS: 'anonymous',
  REGISTERED: 'registered',
} as const;
const GAME_TYPES = Object.values(GAME_TYPE);
const PAGE_REDIRECT_DELAY_MS = 10000;
const LOG_LEVEL = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
} as const;
const CURRENT_LOG_LEVEL = LOG_LEVEL.INFO;

type Stone = (typeof STONE)[keyof typeof STONE];
type Player = (typeof PLAYER)[keyof typeof PLAYER];
type Lead = (typeof LEAD)[keyof typeof LEAD];
type OthelloMode = (typeof OTHELLO_MODE)[keyof typeof OTHELLO_MODE];
type GameType = (typeof GAME_TYPE)[keyof typeof GAME_TYPE];
type BoardArray = Stone[][];
type GameActionSource = 'updateGameByAi' | 'selectCell';

interface GameSituation {
  beforeboard: BoardArray;
  player: Player;
  action?: string;
  afterboard?: BoardArray;
}
interface GameStatus {
  player: Player;
  isGameOver: boolean;
  leadingPlayer: Lead;
  blackStoneCount: number;
  whiteStoneCount: number;
  boardArray: BoardArray;
}
interface UpdatedGameStatus extends GameStatus {
  isGameUpdated: boolean;
}
interface PlayerAndBoardArray {
  player: Player;
  boardArray: BoardArray;
}
interface GameStatusResponse {
  boardArray: BoardArray;
  player: Player;
  blackStoneNum: number;
  whiteStoneNum: number;
  gameOverFlag: boolean;
}
interface UpdatedGameStatusResponse extends GameStatusResponse {
  gameUpdated: boolean;
}
interface BestMoveResponse {
  bestmove: string;
  bestmoveid: string;
}
interface BestMoveRequest {
  nextplayer: Player;
  boardarray: string;
}
interface PlayResultRequest {
  gameresult: Lead;
  gameSituationList: GameSituation[];
}

/**
 * ゲーム中に発生したイベントに際して、呼ばれるコールバックを集めたインターフェース
 */
interface GameControllerCallbacks {
  /**
   * ゲーム終了時に呼ばれるコールバック
   *
   * @param gameStatus ゲーム終了時のゲーム状況
   * @returns
   */
  onGameFinished: (gameStatus: GameStatus) => void;
  /**
   * エラー発生時に呼ばれるコールバック
   *
   * @param error
   * @returns
   */
  onError: (error: unknown) => void;
  /**
   * ゲームの状況変化時に呼ばれるコールバック
   *
   * @param action GameControllerが通知するアクション
   * @returns
   */
  onAction: (action: GameViewAction) => void;
}

interface StoneCounts {
  blackStoneCount: number;
  whiteStoneCount: number;
}

/**
 * ゲーム終了後やエラー後に必ず画面遷移をさせる際のインターフェース
 */
interface GameNavigator {
  moveToResultPage(blackNum: number, whiteNum: number): void;
  moveToErrorPage(): void;
}

/**
 * バックエンドのAPIサーバーとのやり取りのインターフェース
 * （サーバー側ではブラウザのタブごとに、オセロゲームの状態を保持している点に注意。）
 */
interface OthelloApi {
  /** 新しいゲームを開始する */
  fetchNewGameStatus(): Promise<GameStatus>;
  /**
   * 石を置こうとする
   * （置ける場所だった場合には、変化した盤面が返ってくる）
   *
   * @param selectedStonePosition 石を置こうとした場所
   */
  updateOthelloBoard(selectedStonePosition: StonePosition): Promise<UpdatedGameStatus>;
  /**
   * AIモードかつログイン中の場合に呼ばれ、勝ち負け分けを踏まえて、ユーザーの対戦成績を更新する
   * （盤面推移もサーバー側に渡し、盤面推移をサーバー側で検証したうえで、対戦成績が更新される）
   * なお、AIモードかつログイン中において、複数タブを開いて同時並行でプレイしていた場合に、
   * 一番初めに対戦終了したタブのゲームの結果は対戦成績へと反映される一方で、
   * 別タブでのゲームの結果は勝っても負けても対戦成績に反映しないような仕様にしている（リソースサーバ側の対戦成績更新時の判定処理）。
   *
   * @param winner 勝者
   * @param situations 盤面推移の履歴
   */
  postPlayResult(winner: Lead, situations: GameSituation[]): Promise<void>;
  /** 手番のプレイヤーと盤面を取得する */
  fetchPlayerAndBoardArray(): Promise<PlayerAndBoardArray>;
  /**
   * AIが打とうとする手を取得する
   *
   * @param playerAndBoardArray 手番のプレイヤーと盤面
   */
  fetchBestMove(playerAndBoardArray: PlayerAndBoardArray): Promise<BestMoveResponse>;
  /** 石が置ける場所を取得する */
  fetchHintArray(): Promise<BoardArray>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

const customLogger = {
  /* eslint-disable @typescript-eslint/no-unnecessary-condition */
  info: (message: string): void => {
    if (CURRENT_LOG_LEVEL <= LOG_LEVEL.INFO) {
      console.info(message);
    }
  },
  warn: (message: string): void => {
    if (CURRENT_LOG_LEVEL <= LOG_LEVEL.WARN) {
      console.warn(message);
    }
  },
  error: (error: unknown): void => {
    if (CURRENT_LOG_LEVEL <= LOG_LEVEL.ERROR) {
      console.error(error);
    }
  },
  /* eslint-enable @typescript-eslint/no-unnecessary-condition */
};

function isOthelloMode(value: unknown): value is OthelloMode {
  return OTHELLO_MODES.some((mode): boolean => mode === value);
}

/**
 * HTMLのタグに埋め込まれたオセロモード文字列を安全に変換する
 *
 * @param rawOthelloMode HTMLのタグに埋め込まれたオセロモード文字列
 * @returns 定義済みのOthelloMode
 */
function normalizeOthelloMode(rawOthelloMode: unknown): OthelloMode {
  return isOthelloMode(rawOthelloMode) ? rawOthelloMode : OTHELLO_MODE.NORMAL;
}

function isGameType(value: unknown): value is GameType {
  return GAME_TYPES.some((type): boolean => type === value);
}

/**
 * HTMLのタグに埋め込まれたゲームタイプ文字列を安全に変換する
 * @param rawGameType HTMLのタグに埋め込まれたゲームタイプ文字列
 * @returns 定義済みのGameType
 */
function normalizeGameType(rawGameType: unknown): GameType {
  return isGameType(rawGameType) ? rawGameType : GAME_TYPE.ANONYMOUS;
}

/**
 * オセロ盤上の石の位置を表すクラス
 */
class StonePosition {
  readonly #row: number;
  readonly #col: number;

  /**
   * 石の位置を生成する
   *
   * @param row 行番号（1~8）
   * @param col 列番号（1~8）
   * @throws 範囲外の場合
   */
  constructor(row: number, col: number) {
    if (
      !Number.isInteger(row) ||
      !Number.isInteger(col) ||
      row < 1 ||
      row > BOARD_SIZE ||
      col < 1 ||
      col > BOARD_SIZE
    ) {
      throw new Error('石の座標が不正です。');
    }
    this.#row = row;
    this.#col = col;
  }

  /**
   * 2桁の座標文字列からStonePositionを生成する
   *
   * @param stonePositionString
   * @returns 生成されたStonePosition
   * @throws 文字列の形式が不正の場合
   */
  static fromStonePositionString(stonePositionString: string): StonePosition {
    if (!/^[1-8][1-8]$/.test(stonePositionString)) {
      throw new Error('stonePositionStringは1~8までの2桁の数字を想定しています。');
    }
    return new StonePosition(Number(stonePositionString[0]), Number(stonePositionString[1]));
  }

  toString(): string {
    return `${String(this.#row)}${String(this.#col)}`;
  }

  toJSON(): { row: number; col: number } {
    return {
      row: this.#row,
      col: this.#col,
    };
  }
}

/**
 * 盤面推移を管理するクラス
 * （AIモードかつログイン中の場合には、作成した盤面推移をサーバに送る必要があり、そのために盤面推移を作成）
 */
class OthelloHistoryManager {
  #situations: GameSituation[] = [];
  readonly #logger;

  constructor(logger = customLogger) {
    this.#logger = logger;
  }

  reset(): void {
    this.#situations = [];
  }

  getSituations(): GameSituation[] {
    return structuredClone(this.#situations);
  }

  #getLatestSituation(): GameSituation | undefined {
    return this.#situations.at(-1);
  }

  /**
   * 変化前の盤面と手番を格納する
   *
   * @param boardArray 変化前の盤面
   * @param player 手番
   */
  addSituation(boardArray: BoardArray, player: Player): void {
    this.#situations.push({
      beforeboard: structuredClone(boardArray),
      player,
    });
  }

  /**
   * プレイヤーが選択した手を格納する
   *
   * @param action 人間の場合には石を置く位置を表す文字列、AIの場合は石を置く位置と対応づけることができる文字列（サーバ側では文字列から位置を復元させることができる）
   */
  updateLatestAction(action: string): void {
    // すでにactionが存在していた場合には上書きする。
    const latestSituation = this.#getLatestSituation();
    if (latestSituation === undefined) {
      throw new Error('lastestSituationが存在しません。');
    }
    latestSituation.action = action;
  }

  /**
   * 変化後の盤面を格納する
   *
   * @param boardArray 変化後の盤面
   */
  updateLatestAfterBoard(boardArray: BoardArray): void {
    const latestSituation = this.#getLatestSituation();
    if (latestSituation === undefined) {
      throw new Error('lastestSituationが存在しません。');
    }
    latestSituation.afterboard = structuredClone(boardArray);
  }

  logLatestSituation(label: string): void {
    const latestSituation = this.#getLatestSituation();
    this.#logger.info(`[${label}] ${JSON.stringify(latestSituation)}`);
  }

  logSituationCount(label: string): void {
    this.#logger.info(`[${label}] 累計シチュエーション数: ${String(this.#situations.length)}`);
  }
}

/**
 * 盤面のマスごとに、石とヒント石の状態を確認して、CSSのクラス名を決める
 *
 * @param stone 盤面のとあるマスの石
 * @param hintStone 盤面のとあるマスのヒント石
 * @returns CSSのクラス名
 */
function getDiscClassName(stone: Stone, hintStone: Stone | null): string {
  if (stone === STONE.SENTINEL || hintStone === STONE.SENTINEL) {
    throw new Error('異常');
  }

  // ヒント石ありの場合には、ヒント石の状況を描画
  if (hintStone !== null && hintStone !== STONE.EMPTY) {
    // ヒント石があるときは、通常石はEMPTYのはず
    if (stone !== STONE.EMPTY) {
      throw new Error('不整合');
    }
    return `hint-setting ${hintStone === STONE.BLACK ? 'is-black' : 'is-white'}`;
  }

  // それ以外の場合（hintStoneがnull、もしくはEMPTYの場合）には、通常石の状況を描画
  const stoneClass =
    stone === STONE.BLACK ? 'is-black' : stone === STONE.WHITE ? 'is-white' : 'is-empty';
  return `stone-setting ${stoneClass}`;
}

/**
 * ゲーム終了後やエラー後に必ず画面遷移をさせる際のインターフェースの実装クラス
 */
class OthelloGameNavigator implements GameNavigator {
  readonly #othelloMode: OthelloMode;
  readonly #type: GameType;

  constructor(othelloMode: OthelloMode, type: GameType) {
    this.#othelloMode = othelloMode;
    this.#type = type;
  }

  moveToResultPage(blackNum: number, whiteNum: number): void {
    const resultPageUrl = new URL(
      `/othello/result/${encodeURIComponent(this.#othelloMode)}`,
      window.location.origin,
    );
    resultPageUrl.searchParams.set('type', this.#type);
    resultPageUrl.searchParams.set('blackNum', String(blackNum));
    resultPageUrl.searchParams.set('whiteNum', String(whiteNum));
    setTimeout((): void => {
      window.location.replace(resultPageUrl);
    }, PAGE_REDIRECT_DELAY_MS);
  }

  moveToErrorPage(): void {
    setTimeout((): void => {
      window.location.replace('/othello/error');
    }, PAGE_REDIRECT_DELAY_MS);
  }
}

function isBoardArray(value: unknown): value is BoardArray {
  if (!Array.isArray(value) || value.length !== BOARD_SIZE_PLUS_SENTINEL) {
    return false;
  }

  for (let row = 0; row < BOARD_SIZE_PLUS_SENTINEL; row++) {
    const boardRow: unknown = value[row];

    if (!Array.isArray(boardRow) || boardRow.length !== BOARD_SIZE_PLUS_SENTINEL) {
      return false;
    }

    for (let col = 0; col < BOARD_SIZE_PLUS_SENTINEL; col++) {
      const stone: unknown = boardRow[col];

      const isSentinelPosition =
        row === 0 ||
        row === BOARD_SIZE_PLUS_SENTINEL - 1 ||
        col === 0 ||
        col === BOARD_SIZE_PLUS_SENTINEL - 1;

      if (isSentinelPosition) {
        if (stone !== STONE.SENTINEL) {
          return false;
        }
      } else {
        if (stone !== STONE.EMPTY && stone !== STONE.BLACK && stone !== STONE.WHITE) {
          return false;
        }
      }
    }
  }
  return true;
}

function isPlayer(value: unknown): value is Player {
  return value === PLAYER.BLACK || value === PLAYER.WHITE;
}

function isStoneCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= CELL_COUNT;
}

function countStone(boardArray: BoardArray): StoneCounts {
  let blackStoneCount = 0;
  let whiteStoneCount = 0;
  for (let row = 1; row <= BOARD_SIZE; row++) {
    for (let col = 1; col <= BOARD_SIZE; col++) {
      const stone = boardArray[row]?.[col];
      if (stone === STONE.BLACK) {
        blackStoneCount++;
      } else if (stone === STONE.WHITE) {
        whiteStoneCount++;
      }
    }
  }
  return {
    blackStoneCount,
    whiteStoneCount,
  };
}

function isGameStatusResponse(value: unknown): value is GameStatusResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  if (
    !('boardArray' in value) ||
    !('player' in value) ||
    !('blackStoneNum' in value) ||
    !('whiteStoneNum' in value) ||
    !('gameOverFlag' in value)
  ) {
    return false;
  }

  const boardArray = value.boardArray;
  if (!isBoardArray(boardArray)) {
    return false;
  }
  const stoneCounts = countStone(boardArray);

  return (
    isPlayer(value.player) &&
    isStoneCount(value.blackStoneNum) &&
    isStoneCount(value.whiteStoneNum) &&
    value.blackStoneNum === stoneCounts.blackStoneCount &&
    value.whiteStoneNum === stoneCounts.whiteStoneCount &&
    typeof value.gameOverFlag === 'boolean'
  );
}

function isUpdatedGameStatusResponse(value: unknown): value is UpdatedGameStatusResponse {
  return (
    isGameStatusResponse(value) && 'gameUpdated' in value && typeof value.gameUpdated === 'boolean'
  );
}

function getLeadingPlayer(blackStoneCount: number, whiteStoneCount: number): Lead {
  if (blackStoneCount > whiteStoneCount) {
    return LEAD.BLACK;
  }

  if (blackStoneCount < whiteStoneCount) {
    return LEAD.WHITE;
  }

  return LEAD.DRAW;
}

/**
 * ブラウザのタブごとに発行されたtabIdを取得する
 *
 * @returns tabId
 */
const getTabId = (): string => {
  const existingTabId = sessionStorage.getItem('tabId');
  if (existingTabId !== null) {
    return existingTabId;
  }

  const newTabId = crypto.randomUUID();
  sessionStorage.setItem('tabId', newTabId);
  return newTabId;
};

/**
 * バックエンドのAPIサーバーとのやり取りのインターフェースの実装クラス
 * （サーバー側ではブラウザのタブごとに、オセロゲームの状態を保持している点に注意。）
 */
class OthelloApiClient implements OthelloApi {
  readonly #base: string;

  constructor(base: string = window.location.origin) {
    this.#base = base;
  }

  #createUrl(path: string): URL {
    return new URL(path, this.#base);
  }

  async #fetchResponse(url: URL, label: string, options?: RequestInit): Promise<Response> {
    const headers = new Headers(options?.headers);
    const tabId = getTabId();
    headers.set('X-Tab-Id', tabId);
    const fetchOptions: RequestInit = {
      ...options,
      headers,
    };

    // tabIdを付与して、リクエストを送る
    // サーバーサイドではセッションとtabIdに紐付けて、オセロゲームの状態を保持している
    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      throw new Error(`${label} レスポンスエラー: ${String(response.status)}`);
    }

    return response;
  }

  async #fetchJson(url: URL, label: string, options?: RequestInit): Promise<unknown> {
    const response = await this.#fetchResponse(url, label, options);
    try {
      const responseJson: unknown = await response.json();
      return responseJson;
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      throw new Error(`${label} JSONパースエラー: ${message}`, { cause: error });
    }
  }

  #createNewGameStatus(response: unknown): GameStatus {
    if (!isGameStatusResponse(response)) {
      throw new Error('レスポンス形式不正');
    }
    const {
      boardArray,
      player,
      blackStoneNum: blackStoneCount,
      whiteStoneNum: whiteStoneCount,
      gameOverFlag: isGameOver,
    } = response;
    const leadingPlayer = getLeadingPlayer(blackStoneCount, whiteStoneCount);
    return {
      player,
      isGameOver,
      leadingPlayer,
      blackStoneCount,
      whiteStoneCount,
      boardArray,
    };
  }

  async fetchNewGameStatus(): Promise<GameStatus> {
    const url = this.#createUrl('/othello/v1/new-game');
    const response = await this.#fetchJson(url, 'fetchNewGameStatus');
    const gameStatus = this.#createNewGameStatus(response);
    return gameStatus;
  }

  #createUpdatedGameStatus(response: unknown): UpdatedGameStatus {
    if (!isUpdatedGameStatusResponse(response)) {
      throw new Error('レスポンス形式不正');
    }
    const {
      boardArray,
      player,
      blackStoneNum: blackStoneCount,
      whiteStoneNum: whiteStoneCount,
      gameOverFlag: isGameOver,
      gameUpdated: isGameUpdated,
    } = response;
    const leadingPlayer = getLeadingPlayer(blackStoneCount, whiteStoneCount);
    return {
      player,
      isGameOver,
      leadingPlayer,
      blackStoneCount,
      whiteStoneCount,
      boardArray,
      isGameUpdated,
    };
  }

  async updateOthelloBoard(selectedStonePosition: StonePosition): Promise<UpdatedGameStatus> {
    customLogger.info(`updateOthelloBoard:${selectedStonePosition.toString()}`);
    const url = this.#createUrl('/othello/v1/game-status/update');
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(selectedStonePosition),
    };
    const response = await this.#fetchJson(url, 'updateOthelloBoard', options);
    const gameStatus = this.#createUpdatedGameStatus(response);
    return gameStatus;
  }

  async postPlayResult(winner: Lead, situations: GameSituation[]): Promise<void> {
    const playResultRequest: PlayResultRequest = {
      gameresult: winner,
      gameSituationList: situations,
    };
    const playResultRequestBody = JSON.stringify(playResultRequest);
    customLogger.info(playResultRequestBody);

    const url = this.#createUrl('/ai-othello/v2/playresult/update');
    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: playResultRequestBody,
    };
    await this.#fetchResponse(url, 'postPlayResult', options);
  }

  async fetchPlayerAndBoardArray(): Promise<PlayerAndBoardArray> {
    const url = this.#createUrl('/othello/v1/game-status');
    const response = await this.#fetchJson(url, 'fetchPlayerAndBoardArray');

    if (
      typeof response !== 'object' ||
      response === null ||
      !('player' in response) ||
      !('boardArray' in response) ||
      !isPlayer(response.player) ||
      !isBoardArray(response.boardArray)
    ) {
      throw new Error('レスポンス形式不正');
    }

    return {
      player: response.player,
      boardArray: response.boardArray,
    };
  }

  async fetchBestMove(playerAndBoardArray: PlayerAndBoardArray): Promise<BestMoveResponse> {
    const nextplayer = playerAndBoardArray.player;
    const boardArray = playerAndBoardArray.boardArray;
    const url = this.#createUrl('/ai-othello/v2/best-move');
    const requestBody: BestMoveRequest = {
      nextplayer,
      boardarray: JSON.stringify(boardArray),
    };
    const options: RequestInit = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    };

    const response = await this.#fetchJson(url, 'fetchBestMove', options);

    if (
      typeof response !== 'object' ||
      response === null ||
      !('bestmove' in response) ||
      !('bestmoveid' in response) ||
      typeof response.bestmove !== 'string' ||
      typeof response.bestmoveid !== 'string'
    ) {
      throw new Error('レスポンス形式不正');
    }

    return {
      bestmove: response.bestmove,
      bestmoveid: response.bestmoveid,
    };
  }

  async fetchHintArray(): Promise<BoardArray> {
    const url = this.#createUrl('/othello/v1/game-status/hint');

    const response = await this.#fetchJson(url, 'getHint');

    if (!isBoardArray(response)) {
      throw new Error('レスポンス形式不正');
    }

    return response;
  }
}

class InitializationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = new.target.name;
  }
}

/**
 * オセロ処理を行うクラス
 * 盤面推移の作成も管理している
 */
class OthelloGameService {
  readonly #othelloHistoryManager;
  readonly #othelloApi;
  readonly #othelloMode;
  readonly #type;

  constructor(
    othelloHistoryManager: OthelloHistoryManager,
    othelloApi: OthelloApi,
    othelloMode: OthelloMode,
    type: GameType,
  ) {
    this.#othelloHistoryManager = othelloHistoryManager;
    this.#othelloApi = othelloApi;
    this.#othelloMode = othelloMode;
    this.#type = type;
  }

  /**
   * 新しいゲームを開始する
   * @returns 新しいゲーム開始直後のゲーム状態
   */
  async startNewGame(): Promise<GameStatus> {
    const gameStatus = await this.#othelloApi.fetchNewGameStatus();

    if (gameStatus.isGameOver) {
      throw new InitializationError('初期化直後にisGameOverがtrueになっており、想定外です。');
    }

    // 以降はisGameOverがfalseの場合
    this.#othelloHistoryManager.reset();
    this.#othelloHistoryManager.addSituation(gameStatus.boardArray, gameStatus.player);
    this.#othelloHistoryManager.logLatestSituation('startNewGame gameSituation');

    return gameStatus;
  }

  /**
   * AIが石を配置しようとする
   * @returns AIによる手が終わったあとのゲーム状態
   */
  async playByAi(): Promise<UpdatedGameStatus> {
    const playerAndBoardArray = await this.#othelloApi.fetchPlayerAndBoardArray();
    // bestmoveidはクライアントサイドでは中身を検証することができない乱数が含まれている。
    const { bestmove: bestMovePositionString, bestmoveid: bestMoveId } =
      await this.#othelloApi.fetchBestMove(playerAndBoardArray);
    const selectedStonePositionByAi = StonePosition.fromStonePositionString(bestMovePositionString);
    customLogger.info('playByAi:finish fetchBestMove');

    // AIモードかつ登録ユーザーの場合に、サーバー側での検証に必要となる盤面推移を記録している。
    // bestMoveIdには乱数が含まれており、bestMoveIdを盤面推移のactionとして記録する。
    // なお、ゲーム終了後、対戦成績を更新する際には、盤面推移をクライアントサイドからサーバーサイドに渡す。
    // 受け取ったサーバーサイドは、リソースサーバに転送し、リソースサーバ内でbestMoveId等を検証し、検証を通過した場合に限って、対戦成績を更新している。
    this.#othelloHistoryManager.updateLatestAction(bestMoveId);
    this.#othelloHistoryManager.logLatestSituation('playByAi gameSituation');

    customLogger.info('playByAi:start updateOthelloBoard');
    const gameStatus = await this.#othelloApi.updateOthelloBoard(selectedStonePositionByAi);
    customLogger.info('playByAi:finish updateOthelloBoard');
    // 盤面更新結果をもとに、盤面推移の履歴を更新する。
    this.#updateHistory(gameStatus, 'playByAi');
    return gameStatus;
  }

  /**
   * 人間が石を配置しようとする
   * （間違えて置けない場所をクリックした等、置けなかった場合には盤面等は変化しない）
   * @param selectedStonePosition 人間が配置しようとした石の場所
   * @returns 人間が石の配置を試みたあとのゲーム状態
   */
  async playByHuman(selectedStonePosition: StonePosition): Promise<UpdatedGameStatus> {
    // 石を置ける場所かどうかにかかわらず、選択した位置をactionとして記録する。
    // 前回選択した位置が石を置けない場所だった場合には、前回のactionを上書きすることになる。
    this.#othelloHistoryManager.updateLatestAction(selectedStonePosition.toString());
    this.#othelloHistoryManager.logLatestSituation('playByHuman gameSituation');

    customLogger.info('playByHuman:start updateOthelloBoard');
    const gameStatus = await this.#othelloApi.updateOthelloBoard(selectedStonePosition);
    customLogger.info('playByHuman:finish updateOthelloBoard');
    // 盤面更新結果をもとに、盤面推移の履歴を更新する。
    this.#updateHistory(gameStatus, 'playByHuman');
    return gameStatus;
  }

  /**
   * 対戦成績を更新する
   * （AIモードかつログイン中の場合に限り、対戦成績を更新する）
   * なお、AIモードかつログイン中において、複数タブを開いて同時並行でプレイしていた場合に、
   * 一番初めに対戦終了したタブのゲームの結果は対戦成績へと反映される一方で、
   * 別タブでのゲームの結果は勝っても負けても対戦成績に反映しないような仕様にしている（リソースサーバ側の対戦成績更新時の判定処理）。
   *
   * @param gameStatus ゲーム状態
   * @returns
   */
  async savePlayResult(gameStatus: GameStatus): Promise<void> {
    if (this.#othelloMode !== OTHELLO_MODE.AI || this.#type !== GAME_TYPE.REGISTERED) {
      return;
    }

    // ログインユーザーの対戦成績を、ゲーム結果に基づいて更新する。
    // サーバーサイドでは、ログインユーザーのユーザー名を把握しており、該当ユーザーの対戦成績を更新する。
    // 直接リソースサーバーにリクエストを送るのではなく、OAuthクライアントのウェブアプリ経由で実行する。
    const winner = gameStatus.leadingPlayer;
    const situations = this.#othelloHistoryManager.getSituations();
    // 対戦成績の更新
    // エラーのキャッチは、updateGameByAiおよびselectCellの呼び出し元で行う。
    // なお、レスポンスエラーが発生した場合には、エラー画面に遷移する仕様とする。
    await this.#othelloApi.postPlayResult(winner, situations);
    customLogger.info('対戦成績を更新しました。');
  }

  #updateHistory(updatedGameStatus: UpdatedGameStatus, sourceLabel: string): void {
    const { player, isGameOver, boardArray, isGameUpdated } = updatedGameStatus;

    if (!isGameUpdated && !isGameOver) {
      return;
    }

    if (!isGameUpdated) {
      this.#othelloHistoryManager.logSituationCount(sourceLabel);
      return;
    }

    // 以降はisGameUpdatedがtrue
    this.#othelloHistoryManager.updateLatestAfterBoard(boardArray);
    this.#othelloHistoryManager.logLatestSituation(`${sourceLabel} gameSituation`);
    if (isGameOver) {
      this.#othelloHistoryManager.logSituationCount(sourceLabel);
      return;
    }

    // 以降はisGameOverがfalse
    this.#othelloHistoryManager.addSituation(boardArray, player);
    this.#othelloHistoryManager.logLatestSituation(`${sourceLabel} nextGameSituation`);
    return;
  }
}

/**
 * オセロゲームの流れをコントロールするクラス
 * Reactに状況変化を知らせる役割も担う
 */
class GameController {
  // React側で破棄処理が開始されたこととを示す状態フラグ
  // このフラグを参照して、廃棄されたGameControllerからReactへの通知や画面遷移を抑止する。
  // 例えば、ReactのStrictModeなどによって初期化処理が再実行された際に、1回目のGameControllerによるReactへの通知や画面遷移を抑止する。
  // ただし、このフラグをtrueにしたとしても、進行中の非同期処理やAPIリクエストのキャンセルは行わない点に注意。
  #isDisposed = false;

  // 以下の3つのいずれかがtrueの場合には、クリックの処理を行わずに止める。
  #isProcessing = false;
  #isGameOver = false;
  #isError = false;

  readonly #othelloMode;

  readonly #othelloGameService;

  readonly #gameControllerCallbacks;

  readonly #othelloApi;

  constructor(
    othelloMode: OthelloMode,
    othelloGameService: OthelloGameService,
    gameControllerCallbacks: GameControllerCallbacks,
    othelloApi: OthelloApi,
  ) {
    this.#othelloMode = othelloMode;
    this.#othelloGameService = othelloGameService;
    this.#gameControllerCallbacks = gameControllerCallbacks;
    this.#othelloApi = othelloApi;
  }

  /**
   * React側でgameControllerが破棄されたことを記録する。
   */
  dispose(): void {
    this.#isDisposed = true;
  }

  /**
   * Reactにゲーム状況の変化を知らせる
   * （知らせを受けたReact側で描画へと反映させる）
   * @param action GameControllerが通知するアクション
   * @returns
   */
  #dispatch(action: GameViewAction): void {
    if (this.#isDisposed) {
      return;
    }

    this.#gameControllerCallbacks.onAction(action);
  }

  /**
   * ゲーム終了を知らせる
   * @param gameStatus
   * @returns
   */
  #notifyGameFinished(gameStatus: GameStatus): void {
    if (this.#isDisposed) {
      return;
    }

    this.#gameControllerCallbacks.onGameFinished(gameStatus);
  }

  /**
   * エラー発生を知らせる
   * @param error
   * @returns
   */
  #notifyError(error: unknown): void {
    if (this.#isDisposed) {
      return;
    }

    this.#gameControllerCallbacks.onError(error);
  }

  async #finishGame(gameStatus: GameStatus): Promise<void> {
    await this.#othelloGameService.savePlayResult(gameStatus);
    this.#notifyGameFinished(gameStatus);
  }

  async #controlGame(gameStatus: UpdatedGameStatus, sourceLabel: GameActionSource): Promise<void> {
    const { isGameOver, isGameUpdated } = gameStatus;
    if (isGameUpdated) {
      customLogger.info(`${sourceLabel}:盤面がアップデートされました。`);
      this.#dispatch({
        type: 'GAME_STATUS_UPDATED',
        gameStatus,
      });
    }

    if (isGameOver) {
      await this.#finishGame(gameStatus);
    } else {
      customLogger.info(`${sourceLabel}:gameOverではありません。`);
    }
  }

  /**
   * AIが石を置いてゲームを進行させる
   * @returns ゲームオーバーであるか否か
   */
  async #updateGameByAi(): Promise<boolean> {
    // 手番がAIである限り、最大MAX_CONSECUTIVE_AI_TURNS回までAIがゲームを進行させ続ける。
    // AIの手番が連続する場合があるが、無限ループ防止の観点から連続実行回数に上限を設けている。
    for (let i = 0; i < MAX_CONSECUTIVE_AI_TURNS; i++) {
      const gameStatus = await this.#othelloGameService.playByAi();
      await this.#controlGame(gameStatus, 'updateGameByAi');
      if (gameStatus.isGameOver) {
        return true;
      }

      // 手番がAIではなくなったら、呼び出し元に戻る
      if (gameStatus.player !== AI_PLAYER) {
        return false;
      }
    }
    throw new Error('AIによる黒番の連続が想定外です。');
  }

  /**
   * 人間による盤面クリックを処理する
   * AIモードの場合、人間の操作後にAI側の手番であれば、AIが石を置いてゲームを進行させる
   * @param selectedStonePosition 人間が石を置こうとした位置
   * @returns ゲームオーバーであるか否か
   */
  async #selectCell(selectedStonePosition: StonePosition): Promise<boolean> {
    customLogger.info(`selectCell:${selectedStonePosition.toString()}がクリックされました。`);
    const gameStatus = await this.#othelloGameService.playByHuman(selectedStonePosition);
    await this.#controlGame(gameStatus, 'selectCell');
    if (gameStatus.isGameOver) {
      return true;
    }

    if (this.#othelloMode === OTHELLO_MODE.AI && gameStatus.player === AI_PLAYER) {
      const isGameOver = await this.#updateGameByAi();
      return isGameOver;
    }
    return false;
  }

  /**
   * 人間が盤面をクリックし、オセロゲームを進める
   * @param selectedStonePosition
   * @returns
   */
  async executeHumanPlayerAction(selectedStonePosition: StonePosition): Promise<void> {
    // 他の処理中や、ゲーム終了後、エラー画面遷移待ちの場合には、操作を受け付けない仕様
    if (this.#isProcessing || this.#isGameOver || this.#isError) {
      return;
    }

    this.#isProcessing = true;
    this.#dispatch({
      type: 'PROCESSING_STARTED',
    });

    try {
      this.#isGameOver = await this.#selectCell(selectedStonePosition);
      if (this.#isGameOver) {
        this.#dispatch({
          type: 'GAME_OVER',
        });
      }
    } catch (error) {
      this.#isError = true;
      this.#notifyError(error);
      this.#dispatch({
        type: 'ERROR_OCCURRED',
      });
    } finally {
      this.#isProcessing = false;
      this.#dispatch({
        type: 'PROCESSING_FINISHED',
      });
    }
  }

  /**
   * 対戦途中で、オセロゲームを振り出しに戻す
   * @returns
   */
  async restartGame(): Promise<void> {
    // ゲーム終了後には、Restart操作を受け付けない仕様。なお、他の処理中や、エラー画面遷移待ちの際にもRestart操作を受け付けない仕様。
    // ゲームの勝ち負けが決まった際には、必ず結果ページに遷移させる仕様にしており、勝ち負けが決まったあとに、イチからゲームをやり直すのは禁止している。
    if (this.#isProcessing || this.#isGameOver || this.#isError) {
      return;
    }

    // フロントエンドのコードには、対戦成績の取得がない。
    // AIモードにおけるログインユーザーの対戦成績は、サーバ側の処理で初期表示ページに埋め込んでいる点に注意。
    try {
      this.#isProcessing = true; // 処理開始で、他の処理はブロック。
      this.#isGameOver = false; // #isGameOverがtrueだとするなら、ここに至らないため、もともとfalseであり、不要。初期化の意図を明示するために設定。
      this.#isError = false; // #isErrorがtrueだとするなら、ここに至らないため、もともとfalseであり、不要。初期化の意図を明示するために設定。
      this.#dispatch({
        type: 'PROCESSING_STARTED',
      });
      this.#dispatch({
        type: 'GAME_RESET',
      });

      try {
        const gameStatus = await this.#othelloGameService.startNewGame();
        // 以降はisGameOverがfalseの場合
        const { player } = gameStatus;
        this.#dispatch({
          type: 'GAME_STARTED',
          gameStatus,
        });
        customLogger.info('restartGameにてオセロ盤の初期化が完了しました。');

        if (this.#othelloMode === OTHELLO_MODE.AI && player === AI_PLAYER) {
          const isGameOverAfterUpdated = await this.#updateGameByAi();
          this.#isGameOver = isGameOverAfterUpdated;
          if (isGameOverAfterUpdated) {
            this.#dispatch({
              type: 'GAME_OVER',
            });
          }
        }
      } catch (error: unknown) {
        if (error instanceof InitializationError) {
          // isGameOverがtrueの場合
          this.#isGameOver = true;
          this.#dispatch({
            type: 'GAME_OVER',
          });
        }
        throw error;
      }
    } catch (error) {
      this.#isError = true;
      this.#notifyError(error);
      this.#dispatch({
        type: 'ERROR_OCCURRED',
      });
    } finally {
      this.#isProcessing = false;
      this.#dispatch({
        type: 'PROCESSING_FINISHED',
      });
    }
  }

  /**
   * 対戦途中で、手番側が石を置くことができる位置を取得する
   * @returns
   */
  async getHint(): Promise<void> {
    // 他の処理中や、ゲーム終了後、エラー画面遷移待ちの際には押せない想定。
    // 押せても支障はないかもしれないが、押せない仕様とする。
    if (this.#isProcessing || this.#isGameOver || this.#isError) {
      return;
    }

    // 盤面と手番が変わらないならば、取得できるヒントも変わらない。
    // ここでいうヒントとは、現在の手番のプレイヤーが石を置ける場所を列挙したものだからである。
    try {
      this.#isProcessing = true;
      this.#dispatch({
        type: 'PROCESSING_STARTED',
      });
      const hintArray = await this.#othelloApi.fetchHintArray();
      this.#dispatch({
        type: 'HINT_UPDATED',
        hintArray,
      });
    } catch (error: unknown) {
      const message = getErrorMessage(error);
      // ゲームの進捗に支障がないため、ログのみ。
      customLogger.warn(`エラー：${message}`);
    } finally {
      this.#isProcessing = false;
      this.#dispatch({
        type: 'PROCESSING_FINISHED',
      });
    }
  }
}

/**
 * GameControllerからReactのReducerに通知するアクションの型
 *
 * ゲームの進行に伴う状態変化を表現する。
 */
type GameViewAction =
  | { type: 'PROCESSING_STARTED' }
  | { type: 'PROCESSING_FINISHED' }
  | { type: 'GAME_STARTED'; gameStatus: GameStatus }
  | { type: 'GAME_STATUS_UPDATED'; gameStatus: GameStatus }
  | { type: 'HINT_UPDATED'; hintArray: BoardArray }
  | { type: 'GAME_RESET' }
  | { type: 'GAME_OVER' }
  | { type: 'ERROR_OCCURRED' };

interface GameSituationState {
  isProcessing: boolean;
  isGameOver: boolean;
  isError: boolean;
}
/**
 * Reactで管理するオセロゲーム画面の状態
 *
 * ゲームの進行状態そのものではなく、ゲームの進行状態を画面に反映するための状態を保持する。
 */
interface GameViewState {
  gameStatus: GameStatus | null;
  hintArray: BoardArray | null;
  gameSituationState: GameSituationState;
}
interface OthelloBoardProps {
  boardArray: BoardArray;
  hintArray: BoardArray | null;
  onCellClick: (row: number, col: number) => void;
}
interface OthelloPlayStatusProps {
  player: Player;
  blackStoneCount: number;
  whiteStoneCount: number;
  blackFirstLetter: string;
  whiteFirstLetter: string;
}
interface OthelloPlayButtonProps {
  hintButtonText: string;
  restartButtonText: string;
  disabled: boolean;
  onHintButtonClick: () => void;
  onRestartButtonClick: () => void;
}
interface OthelloAppProps {
  othelloMode: OthelloMode;
  type: GameType;
  blackFirstLetter: string;
  whiteFirstLetter: string;
  hintButtonText: string;
  restartButtonText: string;
}

const initialGameViewState: GameViewState = {
  gameStatus: null,
  hintArray: null,
  gameSituationState: {
    isProcessing: false,
    isGameOver: false,
    isError: false,
  },
};

/**
 * GameControllerから通知されるアクションに基づいて、Reactで管理するゲーム画面の状態を更新するReducer
 *
 * ゲームの進行そのものはGameControllerが担当し、このReducerは画面表示に必要な状態の更新のみを担当する。
 *
 * @param state 更新前の画面状態
 * @param action GameControllerから通知されたアクション
 * @returns 更新後の画面状態
 */
function gameViewReducer(state: GameViewState, action: GameViewAction): GameViewState {
  switch (action.type) {
    case 'PROCESSING_STARTED':
      return {
        ...state,
        gameSituationState: {
          ...state.gameSituationState,
          isProcessing: true,
        },
      };

    case 'PROCESSING_FINISHED':
      return {
        ...state,
        gameSituationState: {
          ...state.gameSituationState,
          isProcessing: false,
        },
      };

    case 'GAME_STARTED':
      return {
        gameStatus: action.gameStatus,
        hintArray: null,
        gameSituationState: {
          ...state.gameSituationState,
          isGameOver: false,
          isError: false,
        },
      };

    case 'GAME_STATUS_UPDATED':
      return {
        ...state,
        gameStatus: action.gameStatus,
        hintArray: null,
      };

    case 'HINT_UPDATED':
      return {
        ...state,
        hintArray: action.hintArray,
      };

    case 'GAME_RESET':
      return {
        ...initialGameViewState,
        gameSituationState: {
          ...initialGameViewState.gameSituationState,
          isProcessing: state.gameSituationState.isProcessing,
        },
      };

    case 'GAME_OVER':
      return {
        ...state,
        gameSituationState: {
          ...state.gameSituationState,
          isGameOver: true,
        },
      };

    case 'ERROR_OCCURRED':
      return {
        ...state,
        gameSituationState: {
          ...state.gameSituationState,
          isError: true,
        },
      };

    default: {
      const exhaustiveCheck: never = action;
      throw new Error(`想定外のaction: ${JSON.stringify(exhaustiveCheck)}`);
    }
  }
}

/**
 * オセロ盤面を描画するReactコンポーネント
 *
 * React.memoによって不要な再レンダリングを抑制する。
 */
// eslint-disable-next-line @typescript-eslint/no-shadow
const OthelloBoard = React.memo(function OthelloBoard({
  boardArray,
  hintArray,
  onCellClick,
}: OthelloBoardProps): React.JSX.Element {
  const cells = [];

  for (let row = 1; row <= BOARD_SIZE; row++) {
    for (let col = 1; col <= BOARD_SIZE; col++) {
      const stone = boardArray[row]?.[col];
      if (stone === undefined) {
        throw new Error('盤面が想定外');
      }
      const hintStone = hintArray?.[row]?.[col] ?? null;
      const className = getDiscClassName(stone, hintStone);
      cells.push(
        <div
          className="cell"
          data-row={String(row)}
          data-col={String(col)}
          key={`${String(row)}-${String(col)}`}
          onClick={(): void => {
            onCellClick(row, col);
          }}
        >
          <div className={`othellodisc ${className}`} />
        </div>,
      );
    }
  }

  return <div className="othellogrid">{cells}</div>;
});

/**
 * 石の数と現在の手番を表示するReactコンポーネント
 *
 * React.memoによって不要な再レンダリングを抑制する。
 */
// eslint-disable-next-line @typescript-eslint/no-shadow
const OthelloPlayStatus = React.memo(function OthelloPlayStatus({
  player,
  blackStoneCount,
  whiteStoneCount,
  blackFirstLetter,
  whiteFirstLetter,
}: OthelloPlayStatusProps): React.JSX.Element {
  const isBlackTurn = player === PLAYER.BLACK;
  const blackStoneLabelClasses = isBlackTurn
    ? 'text-white bg-dark border border-warning border-10 font-weight-bold lead text-center rounded-circle'
    : 'text-white bg-dark border border-dark border-10 lead text-center rounded-circle';
  const whiteStoneLabelClasses = isBlackTurn
    ? 'text-dark bg-white border border-dark border-10 lead text-center rounded-circle'
    : 'text-dark bg-white border border-warning border-10 font-weight-bold lead text-center rounded-circle';
  return (
    <div className="pt-3 pb-2">
      <div className="container">
        <div className="row justify-content-around">
          <div className="col-3 col-md-2">
            <div id="blackStoneLabel" className={blackStoneLabelClasses}>
              <span>{blackFirstLetter}</span>
              <div id="blackStoneNum">{String(blackStoneCount)}</div>
            </div>
          </div>
          <div className="col-3 col-md-2">
            <div id="whiteStoneLabel" className={whiteStoneLabelClasses}>
              <span>{whiteFirstLetter}</span>
              <div id="whiteStoneNum">{String(whiteStoneCount)}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * ヒントボタンやリスタートボタンを表示するReactコンポーネント
 * 操作を受け付けない状態を、ボタンのdisabled属性に反映する。
 * React.memoによって不要な再レンダリングを抑制する。
 */
// eslint-disable-next-line @typescript-eslint/no-shadow
const OthelloPlayButton = React.memo(function OthelloPlayButton({
  hintButtonText,
  restartButtonText,
  disabled,
  onHintButtonClick,
  onRestartButtonClick,
}: OthelloPlayButtonProps): React.JSX.Element {
  return (
    <div className="py-2">
      <div className="container">
        <div className="row">
          <div className="col-md-6 my-1">
            <button
              id="hintButton"
              type="button"
              disabled={disabled}
              className="btn btn-secondary btn-lg btn-block shadow-lg"
              onClick={onHintButtonClick}
            >
              {hintButtonText}
            </button>
          </div>
          <div className="col-md-6 my-1">
            <button
              id="restartGameButton"
              type="button"
              disabled={disabled}
              className="btn btn-secondary btn-lg btn-block shadow-lg"
              onClick={onRestartButtonClick}
            >
              {restartButtonText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

/**
 * オセロゲームの画面状態と、ゲーム進行に必要なインスタンスを管理するカスタムフック
 *
 * useReducerによって、画面状態をReactのstateとして保持し、dispatchされたアクションに応じて、gameViewReducerが画面状態を更新する。
 *
 * useEffectによってゲームの進行に必要なgameControllerインスタンスを初期化する。
 *
 * ただし、gameControllerをuseRefに保持することで、
 * 画面の再レンダリングによってgameControllerインスタンスが再生成されないようにする。
 *
 * また、useEffectのクリーンアップ関数では
 * GameControllerを破棄し、破棄後のインスタンスからReactへの通知や画面遷移が行われないようにする。
 *
 * @param othelloMode オセロモード
 * @param type ゲームタイプ
 * @returns 最新の画面状態とGameControllerを保持するRef
 */
function useOthelloGame(
  othelloMode: OthelloMode,
  type: GameType,
): {
  gameViewState: GameViewState;
  gameControllerRef: React.RefObject<GameController | null>;
} {
  // 初回レンダリング時にはgameViewStateとして初期stateを取得し、2回目以降は最新のstateを取得する。
  const [gameViewState, dispatch] = React.useReducer(gameViewReducer, initialGameViewState);

  // 初回レンダリング時にRefオブジェクトを生成し、2回目以降は同じRefオブジェクトを取得する。
  // 同じRefオブジェクトを使い続けるため、以前のuseEffectで生成したgameControllerも、再レンダリング後に引き続き参照できる。
  const gameControllerRef = React.useRef<GameController | null>(null);

  React.useEffect((): (() => void) => {
    // ゲームの進行に必要なインスタンスを生成し、GameControllerを初期化する。
    const gameNavigator = new OthelloGameNavigator(othelloMode, type);
    const othelloHistoryManager = new OthelloHistoryManager();
    const othelloApi = new OthelloApiClient();
    const othelloGameService = new OthelloGameService(
      othelloHistoryManager,
      othelloApi,
      othelloMode,
      type,
    );

    const gameControllerCallbacks: GameControllerCallbacks = {
      onGameFinished: (gameStatus: GameStatus): void => {
        gameNavigator.moveToResultPage(gameStatus.blackStoneCount, gameStatus.whiteStoneCount);
      },

      onError: (error: unknown): void => {
        customLogger.error(error);
        gameNavigator.moveToErrorPage();
      },

      onAction: (action: GameViewAction): void => {
        customLogger.info(`gameViewAction: ${action.type}`);
        dispatch(action);
      },
    };

    const gameController = new GameController(
      othelloMode,
      othelloGameService,
      gameControllerCallbacks,
      othelloApi,
    );

    gameControllerRef.current = gameController;

    // オセロ盤の初期化と、aiモードの場合の一手目を実行
    void gameController.restartGame();

    return (): void => {
      // gameControllerを破棄済みの状態に変え、gameControllerからReactへの通知や画面遷移がこれ以後は行われないようにする。
      gameController.dispose();

      // Refから古いgameControllerを取り除く。
      gameControllerRef.current = null;
    };
  }, [othelloMode, type]); // オセロモードやゲームタイプが変更された場合には、クリーンアップ後にインスタンスの再生成を行う。

  return {
    gameViewState,
    gameControllerRef,
  };
}

/**
 * オセロゲーム画面を構成するReactコンポーネント
 *
 * useOthelloGameからゲーム画面の状態とgameControllerを取得し、
 * ゲーム状態に応じて各画面コンポーネントを描画する。
 *
 * また、盤面やボタンに対するユーザ操作をgameControllerに委譲する。
 */
function OthelloApp({
  othelloMode,
  type,
  blackFirstLetter,
  whiteFirstLetter,
  hintButtonText,
  restartButtonText,
}: OthelloAppProps): React.JSX.Element | null {
  const { gameViewState, gameControllerRef } = useOthelloGame(othelloMode, type);

  const handleCellClick = React.useCallback(
    (row: number, col: number): void => {
      try {
        const selectedStonePosition = new StonePosition(row, col);
        void gameControllerRef.current?.executeHumanPlayerAction(selectedStonePosition);
      } catch (error: unknown) {
        customLogger.error(error);
      }
    },
    [gameControllerRef],
  );
  const handleHintButtonClick = React.useCallback((): void => {
    void gameControllerRef.current?.getHint();
  }, [gameControllerRef]);
  const handleRestartButtonClick = React.useCallback((): void => {
    void gameControllerRef.current?.restartGame();
  }, [gameControllerRef]);

  const gameStatus = gameViewState.gameStatus;
  const hintArray = gameViewState.hintArray;
  if (gameStatus === null) {
    if (hintArray !== null) {
      throw new Error('想定外です');
    }
    // 両方ともnullなのは、初期状態
    return null;
  }

  const isGameOver = gameViewState.gameSituationState.isGameOver;
  const isProcessing = gameViewState.gameSituationState.isProcessing;
  const isError = gameViewState.gameSituationState.isError;
  const buttonDisabled = isGameOver || isProcessing || isError;

  return (
    <>
      <OthelloPlayStatus
        player={gameStatus.player}
        blackStoneCount={gameStatus.blackStoneCount}
        whiteStoneCount={gameStatus.whiteStoneCount}
        blackFirstLetter={blackFirstLetter}
        whiteFirstLetter={whiteFirstLetter}
      />
      <OthelloBoard
        boardArray={gameStatus.boardArray}
        hintArray={hintArray}
        onCellClick={handleCellClick}
      />
      <OthelloPlayButton
        hintButtonText={hintButtonText}
        restartButtonText={restartButtonText}
        disabled={buttonDisabled}
        onHintButtonClick={handleHintButtonClick}
        onRestartButtonClick={handleRestartButtonClick}
      />
    </>
  );
}

/**
 * DOMの構築完了後に、HTMLに埋め込まれた既定値を取得し、Reactでオセロゲーム画面を描画する。
 */
document.addEventListener(
  'DOMContentLoaded',
  (): void => {
    const gameDom = document.querySelector<HTMLDivElement>('.game');
    if (gameDom === null) {
      throw new Error('想定外のエラーです。');
    }
    const othelloMode = normalizeOthelloMode(gameDom.dataset['mode']);
    const type = normalizeGameType(gameDom.dataset['type']);
    const blackFirstLetter = gameDom.dataset['blackFirstLetter'];
    const whiteFirstLetter = gameDom.dataset['whiteFirstLetter'];
    const hintButtonText = gameDom.dataset['hintButtonText'];
    const restartButtonText = gameDom.dataset['restartButtonText'];
    if (
      blackFirstLetter === undefined ||
      whiteFirstLetter === undefined ||
      hintButtonText === undefined ||
      restartButtonText === undefined
    ) {
      throw new Error('国際化メッセージが取得できません。');
    }

    // 既存のHTML要素をReactのルートとして登録し、オセロゲームを描画する。
    createRoot(gameDom).render(
      <OthelloApp
        othelloMode={othelloMode}
        type={type}
        blackFirstLetter={blackFirstLetter}
        whiteFirstLetter={whiteFirstLetter}
        hintButtonText={hintButtonText}
        restartButtonText={restartButtonText}
      />,
    );
  },
  false,
);
