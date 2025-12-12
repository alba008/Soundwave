# music/models.py

from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class ArtistProfile(models.Model):
    """
    Extend Django user with artist info (like a SoundCloud-style profile).
    """
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="artist_profile",
    )
    display_name = models.CharField(max_length=255, blank=True)
    bio = models.TextField(blank=True)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)
    location = models.CharField(max_length=255, blank=True)

    # Optional: social / external links
    website = models.URLField(blank=True)
    instagram = models.URLField(blank=True)
    soundcloud = models.URLField(blank=True)
    twitter = models.URLField(blank=True)

    def __str__(self):
        return self.display_name or self.user.username


class Track(models.Model):
    """
    Core audio track, uploaded by an artist/user.
    """
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="tracks",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    genre = models.CharField(max_length=100, blank=True)

    audio_file = models.FileField(upload_to="tracks/")
    cover_image = models.ImageField(
        upload_to="covers/", blank=True, null=True
    )

    # Duration in seconds (you can set this after upload / via a task)
    duration_seconds = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Length of the track in seconds",
    )

    is_public = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.title

    # -------- Convenience properties for GraphQL / UI --------
    @property
    def likes_count(self) -> int:
        return self.likes.count()

    @property
    def comments_count(self) -> int:
        return self.comments.count()

    @property
    def plays_count(self) -> int:
        return self.plays.count()

    @property
    def human_duration(self) -> str:
        """
        Returns a human-readable duration, e.g. "3:45" or "1:02:10".
        """
        if not self.duration_seconds:
            return ""
        total = self.duration_seconds
        minutes, seconds = divmod(total, 60)
        hours, minutes = divmod(minutes, 60)
        if hours:
            return f"{hours:d}:{minutes:02d}:{seconds:02d}"
        return f"{minutes:d}:{seconds:02d}"


class Playlist(models.Model):
    """
    User playlists (like SoundCloud playlists).
    Keeps tracks with a simple ManyToMany for now.
    """
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="playlists",
    )
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    # Playlist artwork + visibility
    cover_image = models.ImageField(
        upload_to="playlist_covers/", blank=True, null=True
    )
    is_public = models.BooleanField(default=True)
    is_featured = models.BooleanField(
        default=False,
        help_text="Use this to highlight playlists on the homepage.",
    )

    tracks = models.ManyToManyField(
        "Track",
        related_name="playlists",
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.name} ({self.owner.username})"

    # -------- Convenience helpers --------
    @property
    def track_count(self) -> int:
        return self.tracks.count()

    @property
    def total_duration_seconds(self) -> int:
        from django.db.models import Sum

        agg = self.tracks.aggregate(
            total=Sum("duration_seconds")
        ).get("total")
        return agg or 0

    @property
    def human_duration(self) -> str:
        """
        Human readable total playlist duration, e.g. "1 hr 23 min".
        """
        total = self.total_duration_seconds
        if not total:
            return ""
        minutes, _ = divmod(total, 60)
        hours, minutes = divmod(minutes, 60)
        if hours:
            return f"{hours} hr {minutes} min"
        return f"{minutes} min"


class Like(models.Model):
    """
    A user likes a track.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="likes",
    )
    track = models.ForeignKey(
        Track,
        on_delete=models.CASCADE,
        related_name="likes",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("user", "track")

    def __str__(self):
        return f"{self.user.username} ♥ {self.track.title}"


class Comment(models.Model):
    """
    Comments on a track (like SoundCloud’s comment stream).
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    track = models.ForeignKey(
        Track,
        on_delete=models.CASCADE,
        related_name="comments",
    )
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Comment by {self.user.username} on {self.track.title}"


class Follow(models.Model):
    """
    User follows another user (for 'Stream' / 'Who to follow').
    """
    follower = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="following",
    )
    following = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="followers",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("follower", "following")

    def __str__(self):
        return f"{self.follower.username} -> {self.following.username}"


class TrackPlay(models.Model):
    """
    Every time a user plays a track.
    Powers: listening history, playsCount, trending, etc.
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="track_plays",
    )
    track = models.ForeignKey(
        Track,
        on_delete=models.CASCADE,
        related_name="plays",
    )
    played_at = models.DateTimeField(auto_now_add=True)
    # Optional: where this play came from (library, playlist, browse, etc.)
    source = models.CharField(max_length=50, blank=True)

    class Meta:
        ordering = ["-played_at"]

    def __str__(self):
        return f"{self.user.username} ▶ {self.track.title} at {self.played_at}"


class Repost(models.Model):
    """
    User re-shares a track or playlist to their followers (like SoundCloud repost).
    """
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="reposts",
    )
    track = models.ForeignKey(
        Track,
        on_delete=models.CASCADE,
        related_name="reposts",
        blank=True,
        null=True,
    )
    playlist = models.ForeignKey(
        Playlist,
        on_delete=models.CASCADE,
        related_name="reposts",
        blank=True,
        null=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        target = self.track or self.playlist
        return f"{self.user.username} reposted {target}"
