using System.Collections;
using UnityEngine;

/// <summary>
/// Classic platformer-style HUD (player name / score, star counter, world, time)
/// for the Regabait game. Listens to Pickup.Collected for score and star updates.
/// </summary>
public class RegabaitHUD : MonoBehaviour
{
    [Header("Text References")]
    [SerializeField] private TMPro.TextMeshProUGUI _scoreText;
    [SerializeField] private TMPro.TextMeshProUGUI _starCountText;
    [SerializeField] private TMPro.TextMeshProUGUI _worldText;
    [SerializeField] private TMPro.TextMeshProUGUI _timeText;

    [Header("Banners")]
    [Tooltip("Shown briefly when the level starts.")]
    [SerializeField] private GameObject _worldIntroBanner;
    [Tooltip("Shown when every star has been collected.")]
    [SerializeField] private GameObject _courseClearBanner;
    [Tooltip("Shown when the timer reaches zero.")]
    [SerializeField] private GameObject _timeUpBanner;

    [Header("Settings")]
    [SerializeField] private string _worldName = "1-1";
    [SerializeField] private int _pointsPerStar = 200;
    [SerializeField] private int _timePerStarBonus = 50;
    [Tooltip("Level time limit in seconds.")]
    [SerializeField] private float _timeLimit = 300f;
    [Tooltip("Speed of the countdown. Classic games tick faster than real seconds.")]
    [SerializeField] private float _timeScale = 2.5f;
    [SerializeField] private float _introDuration = 2.5f;

    private int _score;
    private int _starsCollected;
    private int _totalStars;
    private float _timeRemaining;
    private bool _finished;

    private void OnEnable()
    {
        Pickup.Collected += HandlePickupCollected;
    }

    private void OnDisable()
    {
        Pickup.Collected -= HandlePickupCollected;
    }

    private void Start()
    {
        _totalStars = FindObjectsByType<Pickup>().Length;
        _timeRemaining = _timeLimit;

        SetActive(_courseClearBanner, false);
        SetActive(_timeUpBanner, false);
        if (_worldText != null) _worldText.text = _worldName;

        RefreshAll();
        if (_worldIntroBanner != null) StartCoroutine(ShowIntro());
    }

    private void Update()
    {
        if (_finished) return;

        int before = Mathf.CeilToInt(_timeRemaining);
        _timeRemaining = Mathf.Max(0f, _timeRemaining - Time.deltaTime * _timeScale);
        int after = Mathf.CeilToInt(_timeRemaining);
        if (after != before) RefreshTime();

        if (_timeRemaining <= 0f)
        {
            _finished = true;
            SetActive(_timeUpBanner, true);
        }
    }

    private void HandlePickupCollected(Pickup pickup)
    {
        if (_finished) return;

        _starsCollected++;
        _score += _pointsPerStar;
        RefreshScore();
        RefreshStars();

        if (_totalStars > 0 && _starsCollected >= _totalStars)
        {
            _finished = true;
            _score += Mathf.CeilToInt(_timeRemaining) * _timePerStarBonus;
            RefreshScore();
            SetActive(_courseClearBanner, true);
        }
    }

    private IEnumerator ShowIntro()
    {
        _worldIntroBanner.SetActive(true);
        yield return new WaitForSeconds(_introDuration);
        _worldIntroBanner.SetActive(false);
    }

    private void RefreshAll()
    {
        RefreshScore();
        RefreshStars();
        RefreshTime();
    }

    private void RefreshScore()
    {
        if (_scoreText != null) _scoreText.SetText("{0:000000}", _score);
    }

    private void RefreshStars()
    {
        if (_starCountText != null) _starCountText.SetText("x{0:00}", _starsCollected);
    }

    private void RefreshTime()
    {
        if (_timeText != null) _timeText.SetText("{0:000}", Mathf.CeilToInt(_timeRemaining));
    }

    private static void SetActive(GameObject go, bool active)
    {
        if (go != null) go.SetActive(active);
    }
}
